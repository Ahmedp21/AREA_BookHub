using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.System_Admin;
using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class SystemAdminProfileRepository : ISystemAdminProfileRepository
    {
        private readonly UserManager<User> _userManager;

        public SystemAdminProfileRepository(UserManager<User> userManager)
        {
            _userManager = userManager;
        }

        private static SystemAdminProfileResponseDto MapToDto(User user)
        {
            bool isSuspended = user.LockoutEnd.HasValue && user.LockoutEnd > DateTimeOffset.UtcNow;

            return new SystemAdminProfileResponseDto
            {
                AdminId = user.Id,
                FullName = $"{user.Fname} {user.Lname}".Trim(),
                Email = user.Email ?? string.Empty,
                Phone = user.PhoneNumber ?? string.Empty,
                Role = "System Admin",
                AccountStatus = isSuspended ? "Suspended" : "Active",
                MemberSince = user.RegistrationDate 
            };
        }

        public async Task<SystemAdminProfileResponseDto?> GetProfileAsync(Guid adminId)
        {
            var user = await _userManager.FindByIdAsync(adminId.ToString());
            return user == null ? null : MapToDto(user);
        }

        public async Task<SystemAdminProfileResponseDto?> UpdateProfileAsync(Guid adminId, UpdateSystemAdminProfileDto dto)
        {
            var user = await _userManager.FindByIdAsync(adminId.ToString());
            if (user == null)
                return null;

            var parts = dto.FullName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
            user.Fname = parts.Length > 0 ? parts[0] : string.Empty;
            user.Lname = parts.Length > 1 ? parts[1] : string.Empty;
            user.PhoneNumber = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim();

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));

            return MapToDto(user);
        }

        public async Task ChangePasswordAsync(Guid adminId, ChangeSystemAdminPasswordDto dto)
        {
            var user = await _userManager.FindByIdAsync(adminId.ToString());
            if (user == null)
                throw new KeyNotFoundException("System administrator account not found.");

            var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
            if (!result.Succeeded)
                throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));
        }
    }
}
