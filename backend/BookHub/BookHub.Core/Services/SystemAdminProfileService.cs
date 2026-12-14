using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.System_Admin;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class SystemAdminProfileService : ISystemAdminProfileService
    {
        private readonly ISystemAdminProfileRepository _profileRepository;

        public SystemAdminProfileService(ISystemAdminProfileRepository profileRepository)
        {
            _profileRepository = profileRepository;
        }

        public async Task<SystemAdminProfileResponseDto?> GetProfileAsync(Guid adminId)
        {
            return await _profileRepository.GetProfileAsync(adminId);
        }

        public async Task<SystemAdminProfileResponseDto?> UpdateProfileAsync(Guid adminId, UpdateSystemAdminProfileDto dto)
        {
            return await _profileRepository.UpdateProfileAsync(adminId, dto);
        }

        public async Task ChangePasswordAsync(Guid adminId, ChangeSystemAdminPasswordDto dto)
        {
            await _profileRepository.ChangePasswordAsync(adminId, dto);
        }
    }
}
