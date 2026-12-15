using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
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
    public class ClientSettingsRepository : IClientSettingsRepository
    {
        private readonly BookHubDbContext _context;
        private readonly UserManager<User> _userManager;

        public ClientSettingsRepository(
            BookHubDbContext context,
            UserManager<User> userManager)
        {
            _context = context;
            _userManager = userManager;
        }

        private static ClientProfileResponseDto MapToDto(Client client)
        {
            var user = client.ClientNavigation;
            bool isSuspended = user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow;

            return new ClientProfileResponseDto
            {
                ClientId = client.ClientId,
                FullName = $"{user.Fname} {user.Lname}".Trim(),
                Email = user.Email ?? string.Empty,
                PhoneNumber = user.PhoneNumber ?? string.Empty,
                Address = $"{client.ClientNavigation.Street},{client.ClientNavigation.City}" ?? string.Empty,
                Status = isSuspended ? "Suspended" : "Active"
            };
        }

        public async Task<ClientProfileResponseDto?> GetProfileAsync(Guid clientId)
        {
            var client = await _context.Clients
                .AsNoTracking()
                .Include(c => c.ClientNavigation)
                .FirstOrDefaultAsync(c => c.ClientId == clientId);

            return client == null ? null : MapToDto(client);
        }

        public async Task<ClientProfileResponseDto?> UpdateProfileAsync(Guid clientId, UpdateClientProfileDto dto)
        {
            var client = await _context.Clients
                .Include(c => c.ClientNavigation)
                .FirstOrDefaultAsync(c => c.ClientId == clientId);

            if (client == null)
                return null;

            var user = client.ClientNavigation;

            // Update Full Name
            var parts = dto.FullName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
            user.Fname = parts.Length > 0 ? parts[0] : string.Empty;
            user.Lname = parts.Length > 1 ? parts[1] : string.Empty;


            // Update Phone & Client details
            user.PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? null : dto.PhoneNumber.Trim();
            client.ClientNavigation.Street = string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim();


            var identityResult = await _userManager.UpdateAsync(user);
            if (!identityResult.Succeeded)
                throw new InvalidOperationException(string.Join(", ", identityResult.Errors.Select(e => e.Description)));

            await _context.SaveChangesAsync();
            return MapToDto(client);
        }

        public async Task ChangePasswordAsync(Guid clientId, ChangeClientPasswordDto dto)
        {
            var user = await _userManager.FindByIdAsync(clientId.ToString());
            if (user == null)
                throw new KeyNotFoundException("Client account not found.");

            var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
            if (!result.Succeeded)
                throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        public async Task<bool> DeleteAccountAsync(Guid clientId)
        {
            var client = await _context.Clients
                .Include(c => c.ClientNavigation)
                .FirstOrDefaultAsync(c => c.ClientId == clientId);

            if (client == null)
                return false;

            var user = client.ClientNavigation;

            // Delete Client profile record
            _context.Clients.Remove(client);
            await _context.SaveChangesAsync();

            // Permanently delete Identity user
            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
                throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));

            return true;
        }
    }
}
