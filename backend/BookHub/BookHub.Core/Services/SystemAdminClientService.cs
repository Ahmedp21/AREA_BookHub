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
    public class SystemAdminClientService : ISystemAdminClientService
    {
        private readonly ISystemAdminClientRepository _clientRepository;

        public SystemAdminClientService(ISystemAdminClientRepository clientRepository)
        {
            _clientRepository = clientRepository;
        }

        public async Task<List<ClientSummaryDto>> GetAllClientsAsync()
        {
            return await _clientRepository.GetAllClientsAsync();
        }

        public async Task<ClientSummaryDto?> ToggleClientStatusAsync(Guid clientId)
        {
            return await _clientRepository.ToggleClientStatusAsync(clientId);
        }

        public async Task<bool> DeleteClientAsync(Guid clientId)
        {
            return await _clientRepository.DeleteClientAsync(clientId);
        }
    }
}
