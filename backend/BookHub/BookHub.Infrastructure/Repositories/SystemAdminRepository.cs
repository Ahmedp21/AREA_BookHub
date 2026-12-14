using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.System_Admin;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BookHub.Infrastructure.Repositories
{
    public class SystemAdminRepository : ISystemAdminRepository
    {
        private readonly BookHubDbContext _context;
        public SystemAdminRepository(BookHubDbContext context)
        {
            _context = context;
        }
        public async Task<SystemAdminDashboardDTO> GetDashboardAsync()
        {
            var today = DateTime.Today;

            // 1. Calculate the six-month period
            var currentMonth = new DateTime(today.Year, today.Month, 1);
            var startDate = currentMonth.AddMonths(-5);
            var endDate = currentMonth.AddMonths(1);

            // 2. Total Users
            int totalUsers = await _context.Users.CountAsync();

            // 3. Verified Venues (all registered libraries and hobby hubs)
            int totalLibraries = await _context.Libraries.CountAsync();
            int totalHobbyHubs = await _context.Hubs.CountAsync();

            int verifiedVenues = totalLibraries + totalHobbyHubs;

            // 4. Total Orders
            int totalOrders = await _context.Orders.CountAsync();

            // 5. Completed Transactions
            var transactions = await _context.Transactions
                .Where(t =>
                    t.Order.Status == "Completed" &&
                    t.Datetime >= startDate &&
                    t.Datetime < endDate)
                .Select(t => new
                {
                    t.Datetime,
                    t.TotalPrice
                })
                .ToListAsync();

            // 6. Platform Revenue (all-time completed transactions)
            decimal platformRevenue = await _context.Transactions
                .Where(t => t.Order.Status == "Completed")
                .SumAsync(t => (decimal?)t.TotalPrice) ?? 0;

            // 7. User Registrations (last six months)
            var userRegistrations = await _context.Users
                .Where(u =>
                    u.RegistrationDate >= startDate &&
                    u.RegistrationDate < endDate)
                .Select(u => u.RegistrationDate)
                .ToListAsync();

            // 8. Group User Registrations by Month
            var userGrowthGroups = userRegistrations
                .GroupBy(d => new { d.Year, d.Month })
                .ToDictionary(
                    g => (g.Key.Year, g.Key.Month),
                    g => g.Count());

            var userGrowth = Enumerable.Range(0, 6)
                .Select(i =>
                {
                    var month = startDate.AddMonths(i);

                    return new UserGrowthDTO
                    {
                        Month = month.ToString("MMM yyyy"),
                        UsersCount = userGrowthGroups.GetValueOrDefault(
                            (month.Year, month.Month), 0)
                    };
                })
                .ToList();

            // 9. Group Sales Revenue by Month
            var revenueGroups = transactions
                .GroupBy(t => new
                {
                    t.Datetime.Year,
                    t.Datetime.Month
                })
                .ToDictionary(
                    g => (g.Key.Year, g.Key.Month),
                    g => g.Sum(t => t.TotalPrice));

            var salesRevenue = Enumerable.Range(0, 6)
                .Select(i =>
                {
                    var month = startDate.AddMonths(i);

                    return new MonthlySalesRevenueDTO
                    {
                        Month = month.ToString("MMM yyyy"),
                        Revenue = revenueGroups.GetValueOrDefault(
                            (month.Year, month.Month), 0)
                    };
                })
                .ToList();

            // 10. Return Dashboard
            return new SystemAdminDashboardDTO
            {
                TotalUsers = totalUsers,
                VerifiedVenues = verifiedVenues,
                TotalLibraries = totalLibraries,
                TotalHobbyHubs = totalHobbyHubs,
                PlatformRevenue = platformRevenue,
                TotalOrders = totalOrders,
                UserGrowth = userGrowth,
                SalesRevenue = salesRevenue
            };
        }

        public async Task<List<SystemAdminAccountDTO>> GetLibraryAdminsAsync()
        {
            return await _context.LibraryAdministrators
                .Select(a => new SystemAdminAccountDTO
                {
                    AdminId = a.LibraryAdminId,
                    FullName = a.User.Fname + " " + a.User.Lname,
                    Email = a.User.Email!,
                    Role = "Library Admin",
                    AccountStatus = a.User.AccountStatus
                })
                .ToListAsync();
        }

        public async Task<List<SystemAdminAccountDTO>> GetHobbyHubAdminsAsync()
        {
            var hobbyHubIds = _context.HobbyHubs
                .Select(h => h.HubId);

            return await _context.HubAdministrators
                .Where(a => a.Hubs.Any(h => hobbyHubIds.Contains(h.HubId)))
                .Select(a => new SystemAdminAccountDTO
                {
                    AdminId = a.HubAdminId,
                    FullName = a.User.Fname + " " + a.User.Lname,
                    Email = a.User.Email!,
                    Role = "Hobby Hub Admin",
                    AccountStatus = a.User.AccountStatus
                })
                .ToListAsync();
        }

        public async Task<List<SystemAdminAccountDTO>> GetReadingSpaceAdminsAsync()
        {
            var readingSpaceHubIds = _context.ReadingSpaceHubs
                .Select(h => h.HubId);

            return await _context.HubAdministrators
                .Where(a => a.Hubs.Any(h => readingSpaceHubIds.Contains(h.HubId)))
                .Select(a => new SystemAdminAccountDTO
                {
                    AdminId = a.HubAdminId,
                    FullName = a.User.Fname + " " + a.User.Lname,
                    Email = a.User.Email!,
                    Role = "Reading Space Admin",
                    AccountStatus = a.User.AccountStatus
                })
                .ToListAsync();
        }

        public async Task<bool> UpdateAdminStatusAsync(
    Guid adminId,
    string status)
        {
            if (status != "Active" && status != "Deactivated")
                throw new ArgumentException("Invalid account status.");

            var isLibraryAdmin = await _context.LibraryAdministrators
                .AnyAsync(a => a.LibraryAdminId == adminId);

            var isHubAdmin = await _context.HubAdministrators
                .AnyAsync(a => a.HubAdminId == adminId);

            if (!isLibraryAdmin && !isHubAdmin)
                return false;

            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == adminId);

            if (user == null)
                return false;

            try
            {
                user.AccountStatus = status;

                await _context.SaveChangesAsync();

                return true;
            }
            catch (DbUpdateException ex)
            {
                var sqlError = ex.InnerException?.Message;

                throw new Exception(
                    $"Database update failed: {sqlError}", ex);
            }
        }
    }
}
