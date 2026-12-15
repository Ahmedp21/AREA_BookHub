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
    public class ClientLendingsService : IClientLendingsService
    {
        private readonly IClientLendingsRepository _lendingsRepository;

        public ClientLendingsService(IClientLendingsRepository lendingsRepository)
        {
            _lendingsRepository = lendingsRepository;
        }

        public async Task<List<ClientRentalResponseDto>> GetClientRentalsAsync(Guid clientId)
        {
            return await _lendingsRepository.GetClientRentalsAsync(clientId);
        }

        public async Task<ClientRentalResponseDto?> RenewRentalAsync(Guid clientId, int rentId)
        {
            return await _lendingsRepository.RenewRentalAsync(clientId, rentId);
        }

        public async Task<ClientRentalResponseDto?> CancelRentalAsync(Guid clientId, int rentId)
        {
            return await _lendingsRepository.CancelRentalAsync(clientId, rentId);
        }

        public async Task<SoftCopyAccessDto?> GetSoftCopyAccessAsync(Guid clientId, int rentId)
        {
            return await _lendingsRepository.GetSoftCopyAccessAsync(clientId, rentId);
        }

        public async Task<List<ClientOrderReceiptDto>> GetClientReceiptsAsync(Guid clientId)
        {
            return await _lendingsRepository.GetClientReceiptsAsync(clientId);
        }

        public async Task<ClientOrderReceiptDto?> CancelOrderAsync(Guid clientId, int orderId)
        {
            return await _lendingsRepository.CancelOrderAsync(clientId, orderId);
        }
    }
}
