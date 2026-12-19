using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class ClientLendingsRepository : IClientLendingsRepository
    {
        private readonly BookHubDbContext _context;

        public ClientLendingsRepository(BookHubDbContext context)
        {
            _context = context;
        }

        private static ClientRentalResponseDto MapRentToDto(Rent r)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var book = r.ListedBook.Book;
            var provider = r.ListedBook.Provider;
            var providerName = provider?.Library?.Name
                ?? (provider?.Client?.ClientNavigation != null
                    ? $"{provider.Client.ClientNavigation.Fname} {provider.Client.ClientNavigation.Lname}".Trim()
                    : "Provider");
            bool isCancelled = string.Equals(r.Status, "Cancelled", StringComparison.OrdinalIgnoreCase);
            bool isPendingStart = !isCancelled && (today < r.StartDate || string.Equals(r.Status, "Pending", StringComparison.OrdinalIgnoreCase));
            bool isExpired = !isCancelled && !isPendingStart && today > r.EndDate;
            int daysRemaining = r.EndDate.DayNumber - today.DayNumber;
            bool isDueSoon = !isCancelled && !isPendingStart && !isExpired && daysRemaining <= 2;

            string displayStatus = isCancelled ? "Cancelled"
                : isPendingStart ? "Pending Start"
                : isExpired ? "Expired"
                : isDueSoon ? "Due Soon"
                : "Active Rent";

            bool hasSoftCopy = !string.IsNullOrWhiteSpace(book?.Url);

            return new ClientRentalResponseDto
            {
                RentId = r.RentId,
                ListedBookId = r.ListedBookId,
                BookId = book?.BookId ?? 0,
                BookTitle = book?.Title ?? "",
                Author = book?.Author ?? string.Empty,
                Format = book?.DigitalOrPhysical ?? "Physical",
                ProviderName = providerName,
                StartDate = r.StartDate,
                EndDate = r.EndDate,
                WeeklyPrice = r.WeeklyPrice,
                TotalPrice = r.TotalPrice,
                DisplayStatus = displayStatus,
                DaysRemaining = (!isCancelled && !isPendingStart && !isExpired) ? daysRemaining : null,
                HasSoftCopy = hasSoftCopy,
                CanOpenSoftCopy = hasSoftCopy && !isCancelled && !isPendingStart && !isExpired,
                CanRenew = !isCancelled && !isPendingStart,
                CanCancel = isPendingStart,
                Url = book?.Url ?? ""
            };
        }

        public async Task<List<ClientRentalResponseDto>> GetClientRentalsAsync(Guid clientId)
        {
            var rentals = await _context.Rents
                .AsNoTracking()
                .Where(r => r.ClientId == clientId)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Library)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Client)
                            .ThenInclude(c => c!.ClientNavigation)
                .OrderByDescending(r => r.StartDate)
                .ThenByDescending(r => r.RentId)
                .ToListAsync();

            return rentals.Select(MapRentToDto).ToList();
        }

        public async Task<ClientRentalResponseDto?> RenewRentalAsync(Guid clientId, int rentId)
        {
            var rent = await _context.Rents
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Library)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Client)
                            .ThenInclude(c => c!.ClientNavigation)
                .FirstOrDefaultAsync(r => r.RentId == rentId && r.ClientId == clientId);

            if (rent == null)
                return null;

            if (string.Equals(rent.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Cannot renew a cancelled rental.");

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (today < rent.StartDate || string.Equals(rent.Status, "Pending", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Cannot renew a rental before it starts.");

            // Automatically add 1 week (+7 days)
            var baseDate = rent.EndDate < today ? today : rent.EndDate;
            rent.EndDate = baseDate.AddDays(7);
            rent.TotalPrice += rent.WeeklyPrice;
            rent.Status = "Active";

            await _context.SaveChangesAsync();
            return MapRentToDto(rent);
        }

        public async Task<ClientRentalResponseDto?> CancelRentalAsync(Guid clientId, int rentId)
        {
            var rent = await _context.Rents
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Library)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Client)
                            .ThenInclude(c => c!.ClientNavigation)
                .FirstOrDefaultAsync(r => r.RentId == rentId && r.ClientId == clientId);

            if (rent == null)
                return null;

            if (string.Equals(rent.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("This rental is already cancelled.");

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            bool canCancel = today < rent.StartDate || string.Equals(rent.Status, "Pending", StringComparison.OrdinalIgnoreCase);

            if (!canCancel)
                throw new InvalidOperationException("Active or expired rentals cannot be cancelled.");

            rent.Status = "Cancelled";
            rent.ListedBook.Quantity += 1;

            if (rent.ListedBook.Status == "Out of Stock" && rent.ListedBook.Quantity > 0)
                rent.ListedBook.Status = "Active";

            await _context.SaveChangesAsync();
            return MapRentToDto(rent);
        }

        public async Task<SoftCopyAccessDto?> GetSoftCopyAccessAsync(Guid clientId, int rentId)
        {
            var rent = await _context.Rents
                .AsNoTracking()
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .FirstOrDefaultAsync(r => r.RentId == rentId && r.ClientId == clientId);

            if (rent == null)
                return null;

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (string.Equals(rent.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("This rental has been cancelled.");

            if (today < rent.StartDate || string.Equals(rent.Status, "Pending", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Rental period has not started yet.");

            if (today > rent.EndDate)
                throw new InvalidOperationException("Rental period has expired. Renew to reopen soft-copy access.");

            if (string.IsNullOrWhiteSpace(rent.ListedBook.Book.Url))
                throw new InvalidOperationException("No soft copy is available for this book.");

            return new SoftCopyAccessDto
            {
                RentId = rent.RentId,
                BookTitle = rent.ListedBook.Book.Title,
                SoftCopyUrl = rent.ListedBook.Book.Url,
                ExpiresOn = rent.EndDate
            };
        }

        public async Task<List<ClientOrderReceiptDto>> GetClientReceiptsAsync(Guid clientId)
        {
            var orders = await _context.Orders
                .AsNoTracking()
                .Where(o => o.ClientId == clientId)
                .Include(o => o.Transaction)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.ListedBook)
                        .ThenInclude(lb => lb.Book)
                .OrderByDescending(o => o.Transaction != null ? o.Transaction.Datetime : DateTime.MinValue)
                .ThenByDescending(o => o.OrderId)
                .ToListAsync();

            return orders.Select(o =>
            {
                var items = o.OrderItems.Select(oi => new ClientReceiptItemDto
                {
                    OrderItemId = oi.OrderItemId,
                    ListedBookId = oi.ListedBookId,
                    BookTitle = oi.ListedBook.Book.Title,
                    Author = oi.ListedBook.Book.Author ?? string.Empty,
                    Quantity = oi.Quantity,
                    UnitPrice = oi.ListedBook.Price,
                    SoftCopyUrl = oi.ListedBook.Book.Url
                }).ToList();

                bool isCancelled = string.Equals(o.Status, "Cancelled", StringComparison.OrdinalIgnoreCase);
                bool isPaid = o.Transaction != null;
                string status = isCancelled ? "Cancelled"
                    : !isPaid ? "Pending Payment"
                    : string.Equals(o.Status, "Delivered", StringComparison.OrdinalIgnoreCase) ? "Delivered"
                    : "Paid";

                return new ClientOrderReceiptDto
                {
                    OrderId = o.OrderId,
                    ItemCount = items.Sum(i => i.Quantity),
                    PaymentDate = o.Transaction?.Datetime,
                    PaymentMethod = o.Transaction?.PaymentMethod ?? "Unpaid",
                    TotalPrice = o.Transaction?.TotalPrice ?? items.Sum(i => i.Quantity * i.UnitPrice),
                    Status = status,
                    CanCancel = !isCancelled && !isPaid,
                    CanOpenSoftCopy = isPaid && !isCancelled && items.Any(i => !string.IsNullOrWhiteSpace(i.SoftCopyUrl)),
                    Items = items
                };
            }).ToList();
        }

        public async Task<ClientOrderReceiptDto?> CancelOrderAsync(Guid clientId, int orderId)
        {
            var order = await _context.Orders
                .Include(o => o.Transaction)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.ListedBook)
                        .ThenInclude(lb => lb.Book)
                .FirstOrDefaultAsync(o => o.OrderId == orderId && o.ClientId == clientId);

            if (order == null)
                return null;

            if (string.Equals(order.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("This order is already cancelled.");

            if (order.Transaction != null)
                throw new InvalidOperationException("Paid orders cannot be cancelled.");

            order.Status = "Cancelled";

            foreach (var item in order.OrderItems)
            {
                item.ListedBook.Quantity += item.Quantity;
                if (item.ListedBook.Status == "Out of Stock" && item.ListedBook.Quantity > 0)
                    item.ListedBook.Status = "Active";
            }

            await _context.SaveChangesAsync();

            var itemsDto = order.OrderItems.Select(oi => new ClientReceiptItemDto
            {
                OrderItemId = oi.OrderItemId,
                ListedBookId = oi.ListedBookId,
                BookTitle = oi.ListedBook.Book.Title,
                Author = oi.ListedBook.Book.Author ?? string.Empty,
                Quantity = oi.Quantity,
                UnitPrice = oi.ListedBook.Price,
                SoftCopyUrl = oi.ListedBook.Book.Url
            }).ToList();

            return new ClientOrderReceiptDto
            {
                OrderId = order.OrderId,
                ItemCount = itemsDto.Sum(i => i.Quantity),
                PaymentDate = null,
                PaymentMethod = "Unpaid",
                TotalPrice = itemsDto.Sum(i => i.Quantity * i.UnitPrice),
                Status = "Cancelled",
                CanCancel = false,
                CanOpenSoftCopy = false,
                Items = itemsDto
            };
        }
    }
}
