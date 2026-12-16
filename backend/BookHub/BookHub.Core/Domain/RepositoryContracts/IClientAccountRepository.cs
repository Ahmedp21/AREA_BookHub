using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.DTOs.SellBook;
namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IClientAccountRepository
    {
        Task<AllClientBookingDTO> GetClientBookingsAsync(Guid clientId);

        Task<ClientMyListingsDTO> GetMyListingsAsync(
    Guid clientId,
    string? status,
    string? search);

        Task<bool> UpdateListingStatusAsync(
            Guid clientId,
            int listedBookId,
            string status);
        Task UpdateListedBookAsync(int listedBookId, SellBookRequestDTO request);

        Task<bool> DeleteListingAsync(
            Guid clientId,
            int listedBookId);
    }
}
