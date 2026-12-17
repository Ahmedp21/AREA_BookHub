using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.System_Admin;
using BookHub.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class SystemAdminClientRepository : ISystemAdminClientRepository
    {
        private readonly BookHubDbContext _context;
        private readonly UserManager<User> _userManager;

        public SystemAdminClientRepository(
            BookHubDbContext context,
            UserManager<User> userManager)
        {
            _context = context;
            _userManager = userManager;
        }
        public async Task<bool> DeleteClientAsync(Guid clientId)
        {
            var client = await _context.Clients
                            .Include(c => c.ClientNavigation)
                            .FirstOrDefaultAsync(c => c.ClientId == clientId);

            if (client == null)
                return false;

            var user = client.ClientNavigation;

            // Remove Client record first to satisfy FK constraint with AspNetUsers
            _context.Clients.Remove(client);
            await _context.SaveChangesAsync();

            // Delete Identity user completely so they can never log in again
            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
                throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));

            return true;
        }

        public async Task<List<ClientSummaryDto>> GetAllClientsAsync()
        {
            var clients = await _context.Clients
                            .AsNoTracking()
                            .Include(c => c.ClientNavigation)
                            .Select(c => new
                            {
                                c.ClientId,
                                User = c.ClientNavigation,
                                OrdersCount = c.Orders.Count(),
                                BookingsCount = c.Bookings.Count()
                            })
                            .ToListAsync();

            return clients.Select(x =>
            {
                bool isSuspended = x.User.LockoutEnd.HasValue && x.User.LockoutEnd > DateTimeOffset.UtcNow;

                return new ClientSummaryDto
                {
                    ClientId = x.ClientId,
                    FullName = $"{x.User.Fname} {x.User.Lname}".Trim(),
                    Email = x.User.Email ?? string.Empty,
                    Role = "Client",
                    IsActive = !isSuspended,
                    Status = isSuspended ? "Suspended" : "Active",
                    OrdersCount = x.OrdersCount,
                    BookingsCount = x.BookingsCount,
                    JoinDate = x.User.RegistrationDate 
                };
            })
            .OrderByDescending(c => c.JoinDate)
            .ToList();
        }

        public async Task<ClientSummaryDto?> ToggleClientStatusAsync(Guid clientId)
        {
            var client = await _context.Clients
                            .Include(c => c.ClientNavigation)
                            .Include(c => c.Orders)
                            .Include(c => c.Bookings)
                                .ThenInclude(b => b.HobbyBooking)
                            .Include(c => c.Bookings)
                                .ThenInclude(b => b.NormalBooking)
                            .FirstOrDefaultAsync(c => c.ClientId == clientId);

            if (client == null)
                return null;

            var user = client.ClientNavigation;
            bool currentlySuspended = user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow;

            if (currentlySuspended)
            {
                user.LockoutEnd = null;
                user.AccountStatus = "Active";
            }
            else
            {
                user.LockoutEnabled = true;
                user.LockoutEnd = DateTimeOffset.MaxValue;
                user.AccountStatus = "Suspended";
            }

            await _userManager.UpdateAsync(user);

            bool isNowSuspended = !currentlySuspended;
            return new ClientSummaryDto
            {
                ClientId = client.ClientId,
                FullName = $"{user.Fname} {user.Lname}".Trim(),
                Email = user.Email ?? string.Empty,
                Role = "Client",
                IsActive = !isNowSuspended,
                Status = isNowSuspended ? "Suspended" : "Active",
                OrdersCount = client.Orders.Count,
                BookingsCount = client.Bookings.Count,
                JoinDate = user.RegistrationDate
            };
        }
    }
}
