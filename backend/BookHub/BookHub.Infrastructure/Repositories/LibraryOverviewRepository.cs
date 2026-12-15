using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.OverView;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class LibraryOverviewRepository : ILibraryOverviewRepository
    {
        private readonly BookHubDbContext _context;

        public LibraryOverviewRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<LibraryOverviewResponseDto?> GetLibraryOverviewAsync(Guid userId, bool isSystemAdmin, int? libraryId = null)
        {
            var libraryQuery = _context.Libraries.AsNoTracking();

            var library = isSystemAdmin
                ? (libraryId.HasValue
                    ? await libraryQuery.FirstOrDefaultAsync(l => l.LibraryId == libraryId.Value)
                    : await libraryQuery.OrderBy(l => l.LibraryId).FirstOrDefaultAsync())
                : await libraryQuery.FirstOrDefaultAsync(l => l.LibraryAdminId == userId);

            if (library == null)
                return null;

            int providerId = library.LibraryId;
            var now = DateTime.UtcNow;
            var today = DateOnly.FromDateTime(now);

            // 1. Listings & Inventory
            var listings = await _context.ListedBooks
                .AsNoTracking()
                .Where(lb => lb.ProviderId == providerId)
                .Include(lb => lb.Book)
                .ToListAsync();

            int totalTitles = listings.Select(lb => lb.BookId).Distinct().Count();
            int physicalCopies = listings.Sum(lb => lb.Quantity);
            int activeListingsCount = listings.Count(lb => lb.Status == "Active");
            int digitalBooksCount = listings.Count(lb => !string.IsNullOrWhiteSpace(lb.Book.Url));

            // 2. Rentals for this Library
            var rentals = await _context.Rents
                .AsNoTracking()
                .Where(r => r.ListedBook.ProviderId == providerId)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .ToListAsync();

            int pendingBorrowsCount = rentals.Count(r => string.Equals(r.Status, "Pending", StringComparison.OrdinalIgnoreCase));
            int activeRentalsCount = rentals.Count(r =>
                !string.Equals(r.Status, "Cancelled", StringComparison.OrdinalIgnoreCase) &&
                !string.Equals(r.Status, "Returned", StringComparison.OrdinalIgnoreCase) &&
                !string.Equals(r.Status, "Pending", StringComparison.OrdinalIgnoreCase) &&
                today >= r.StartDate && today <= r.EndDate);

            var overdueRentals = rentals.Where(r =>
                !string.Equals(r.Status, "Cancelled", StringComparison.OrdinalIgnoreCase) &&
                !string.Equals(r.Status, "Returned", StringComparison.OrdinalIgnoreCase) &&
                today > r.EndDate).ToList();

            decimal rentalRevenue = rentals
                .Where(r => !string.Equals(r.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                .Sum(r => r.TotalPrice);

            // 3. Orders containing this Library's books
            var orderItems = await _context.OrderItems
                .AsNoTracking()
                .Where(oi => oi.ListedBook.ProviderId == providerId)
                .Include(oi => oi.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(oi => oi.Order)
                    .ThenInclude(o => o.Transaction)
                .ToListAsync();

            var validOrderItems = orderItems
                .Where(oi => !string.Equals(oi.Order.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                .ToList();

            var distinctOrders = validOrderItems
                .Select(oi => oi.Order)
                .DistinctBy(o => o.OrderId)
                .ToList();

            int ordersThisMonthCount = distinctOrders.Count(o =>
                o.Transaction != null &&
                o.Transaction.Datetime.Year == now.Year &&
                o.Transaction.Datetime.Month == now.Month);

            decimal salesRevenue = validOrderItems.Sum(oi => oi.Quantity * oi.ListedBook.Price);

            // 4. Last 6 Months Charts
            var last6Months = Enumerable.Range(0, 6)
                .Select(i => new DateTime(now.Year, now.Month, 1).AddMonths(-5 + i))
                .ToList();

            var monthlyRentals = last6Months.Select(m => new MonthlyMetricDto
            {
                Month = m.ToString("MMM", CultureInfo.InvariantCulture),
                Count = rentals.Count(r =>
                    !string.Equals(r.Status, "Cancelled", StringComparison.OrdinalIgnoreCase) &&
                    r.StartDate.Year == m.Year &&
                    r.StartDate.Month == m.Month)
            }).ToList();

            var monthlyOrders = last6Months.Select(m => new MonthlyMetricDto
            {
                Month = m.ToString("MMM", CultureInfo.InvariantCulture),
                Count = distinctOrders.Count(o =>
                    o.Transaction != null &&
                    o.Transaction.Datetime.Year == m.Year &&
                    o.Transaction.Datetime.Month == m.Month)
            }).ToList();

            // 5. Stock Alerts (Out of Stock & Low Stock <= 2)
            var stockAlerts = listings
                .Where(lb => lb.Status != "Unlisted" && lb.Quantity <= 2)
                .OrderBy(lb => lb.Quantity)
                .Select(lb => new LibraryStockAlertDto
                {
                    ListedBookId = lb.ListedBookId,
                    BookTitle = lb.Book.Title,
                    Quantity = lb.Quantity,
                    Status = lb.Quantity == 0 ? "Out of Stock" : "Low Stock"
                })
                .ToList();

            // 6. Recent Branch Activity (Latest Orders, Rentals & Overdues)
            var activities = new List<LibraryRecentActivityDto>();

            activities.AddRange(validOrderItems
                .Where(oi => oi.Order.Transaction != null)
                .Select(oi => new LibraryRecentActivityDto
                {
                    Description = $"Checked out {oi.ListedBook.Book.Title} to Order #ORD-{oi.OrderId}",
                    Timestamp = oi.Order.Transaction!.Datetime,
                    ActivityType = "Order"
                }));

            activities.AddRange(overdueRentals.Select(r => new LibraryRecentActivityDto
            {
                Description = $"Flagged overdue return ({r.ListedBook.Book.Title} · {r.Client.ClientNavigation.Fname} {r.Client.ClientNavigation.Lname})",
                Timestamp = r.EndDate.ToDateTime(TimeOnly.MinValue),
                ActivityType = "Overdue"
            }));

            activities.AddRange(rentals
                .Where(r => !string.Equals(r.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                .Select(r => new LibraryRecentActivityDto
                {
                    Description = $"Rental request for {r.ListedBook.Book.Title} ({r.Status})",
                    Timestamp = r.StartDate.ToDateTime(TimeOnly.MinValue),
                    ActivityType = "Rental"
                }));

            return new LibraryOverviewResponseDto
            {
                LibraryId = library.LibraryId,
                LibraryName = library.Name,
                TotalTitles = totalTitles,
                PhysicalCopies = physicalCopies,
                ActiveListingsCount = activeListingsCount,
                DigitalBooksCount = digitalBooksCount,
                ActiveRentalsCount = activeRentalsCount,
                PendingBorrowsCount = pendingBorrowsCount,
                OverdueReturnsCount = overdueRentals.Count,
                OrdersThisMonthCount = ordersThisMonthCount,
                Revenue = rentalRevenue + salesRevenue,
                MonthlyRentals = monthlyRentals,
                MonthlyOrders = monthlyOrders,
                StockAlerts = stockAlerts,
                RecentActivities = activities
                    .OrderByDescending(a => a.Timestamp)
                    .Take(5)
                    .ToList()
            };
        }
    }
}
