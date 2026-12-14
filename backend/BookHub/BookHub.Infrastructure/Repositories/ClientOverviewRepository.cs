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
    public class ClientOverviewRepository : IClientOverviewRepository
    {
        private readonly BookHubDbContext _context;

        public ClientOverviewRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<ClientOverviewResponseDto?> GetClientOverviewAsync(Guid clientId)
        {
            var client = await _context.Clients
                .AsNoTracking()
                .Include(c => c.ClientNavigation)
                .FirstOrDefaultAsync(c => c.ClientId == clientId);

            if (client == null)
                return null;

            var user = client.ClientNavigation;
            bool isSuspended = user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow;

            var reservedHobbyRoomsCount = await _context.Bookings
                .AsNoTracking()
                .CountAsync(b => b.ClientId == clientId
                              && b.HobbyBooking != null
                              && b.status != "Cancelled");

            var activeListingsCount = await _context.ListedBooks
                .AsNoTracking()
                .CountAsync(lb => lb.Provider.Client.ClientId == clientId && lb.Status == "Active");

            return new ClientOverviewResponseDto
            {
                ClientName = user.UserName ?? string.Empty,
                FullName = $"{user.Fname} {user.Lname}".Trim(),
                RegistrationDate = user.RegistrationDate,
                Status = isSuspended ? "Suspended" : "Active",
                ReservedHobbyRoomsCount = reservedHobbyRoomsCount,
                ActiveListingsCount = activeListingsCount
            };
        }
    }
}
