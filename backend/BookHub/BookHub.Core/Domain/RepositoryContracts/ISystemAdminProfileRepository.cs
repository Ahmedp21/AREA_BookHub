using BookHub.Core.DTOs.System_Admin;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface ISystemAdminProfileRepository
    {
        Task<SystemAdminProfileResponseDto?> GetProfileAsync(Guid adminId);
        Task<SystemAdminProfileResponseDto?> UpdateProfileAsync(Guid adminId, UpdateSystemAdminProfileDto dto);
        Task ChangePasswordAsync(Guid adminId, ChangeSystemAdminPasswordDto dto);
    }
}
