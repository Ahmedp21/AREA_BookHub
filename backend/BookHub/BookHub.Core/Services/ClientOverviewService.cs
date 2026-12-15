using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class ClientOverviewService : IClientOverviewService
    {
        private readonly IClientOverviewRepository _overviewRepository;

        public ClientOverviewService(IClientOverviewRepository overviewRepository)
        {
            _overviewRepository = overviewRepository;
        }

        public async Task<ClientOverviewResponseDto?> GetClientOverviewAsync(Guid clientId)
        {
            return await _overviewRepository.GetClientOverviewAsync(clientId);
        }
    }
}
