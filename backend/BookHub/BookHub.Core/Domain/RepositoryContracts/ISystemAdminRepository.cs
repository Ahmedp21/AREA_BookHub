using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.DTOs.System_Admin;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface ISystemAdminRepository
    {
        Task<SystemAdminDashboardDTO> GetDashboardAsync();

        Task<List<SystemAdminAccountDTO>> GetLibraryAdminsAsync();

        Task<List<SystemAdminAccountDTO>> GetHobbyHubAdminsAsync();

        Task<List<SystemAdminAccountDTO>> GetReadingSpaceAdminsAsync();

        Task<bool> UpdateAdminStatusAsync(Guid adminId, string status);
    }
}
