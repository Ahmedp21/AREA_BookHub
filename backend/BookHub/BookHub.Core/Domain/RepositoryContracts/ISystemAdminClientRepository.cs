using BookHub.Core.DTOs.System_Admin;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface ISystemAdminClientRepository
    {
        Task<List<ClientSummaryDto>> GetAllClientsAsync();
        Task<ClientSummaryDto?> ToggleClientStatusAsync(Guid clientId);
        Task<bool> DeleteClientAsync(Guid clientId);
    }
}
