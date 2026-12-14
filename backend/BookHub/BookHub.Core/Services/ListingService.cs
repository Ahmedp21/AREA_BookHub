using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Listings;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class ListingService : IListingService
    {
        private readonly IListingRepository _listingRepository;

        public ListingService(IListingRepository listingRepository)
        {
            _listingRepository = listingRepository;
        }

        public async Task<List<ListingResponseDto>> GetAllListingsAsync(Guid libraryAdminId)
        {
            return await _listingRepository.GetAllListingAsync(libraryAdminId);
        }

        public async Task<ListingResponseDto?> UpdateListingAsync(Guid libraryAdminId, UpdateListingRequestDto dto)
        {
            if (dto.RentCapability && dto.RentPricePerWeek <= 0)
                throw new InvalidOperationException("Rent Price per week must be greater than 0 when rent capability is enabled.");

            return await _listingRepository.UpdateListingAsync(libraryAdminId,dto);
        }
    }
}
