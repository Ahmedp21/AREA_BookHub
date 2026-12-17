using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.System_Admin;
using BookHub.Core.ServiceContracts;

namespace BookHub.Core.Services
{
    public class SystemAdminService: ISystemAdminService
    {
        private readonly ISystemAdminRepository _systemAdminRepository;
        public SystemAdminService(ISystemAdminRepository systemAdminRepository)
        {
            _systemAdminRepository = systemAdminRepository;
        }
        public async Task<SystemAdminDashboardDTO> GetDashboardAsync()
        {
            return await _systemAdminRepository.GetDashboardAsync();
        }
        public async Task<List<SystemAdminAccountDTO>> GetLibraryAdminsAsync()
        {
            return await _systemAdminRepository.GetLibraryAdminsAsync();
        }

        public async Task<List<SystemAdminAccountDTO>> GetHobbyHubAdminsAsync()
        {
            return await _systemAdminRepository.GetHobbyHubAdminsAsync();
        }

        public async Task<List<SystemAdminAccountDTO>> GetReadingSpaceAdminsAsync()
        {
            return await _systemAdminRepository.GetReadingSpaceAdminsAsync();
        }

        public async Task<bool> UpdateAdminStatusAsync(Guid adminId, string status)
        {
            return await _systemAdminRepository.UpdateAdminStatusAsync(
                adminId,
                status);
        }
    }
}
