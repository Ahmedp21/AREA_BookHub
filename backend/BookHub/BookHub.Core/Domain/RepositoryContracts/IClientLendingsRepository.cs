using BookHub.Core.DTOs.Client_settings;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IClientLendingsRepository
    {
        Task<List<ClientRentalResponseDto>> GetClientRentalsAsync(Guid clientId);
        Task<ClientRentalResponseDto?> RenewRentalAsync(Guid clientId, int rentId);
        Task<ClientRentalResponseDto?> CancelRentalAsync(Guid clientId, int rentId);
        Task<SoftCopyAccessDto?> GetSoftCopyAccessAsync(Guid clientId, int rentId);

        Task<List<ClientOrderReceiptDto>> GetClientReceiptsAsync(Guid clientId);
        Task<ClientOrderReceiptDto?> CancelOrderAsync(Guid clientId, int orderId);
    }
}
