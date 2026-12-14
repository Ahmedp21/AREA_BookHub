using BookHub.Core.DTOs.Library_Admin.Listings;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface IListingService
    {
        Task<List<ListingResponseDto>> GetAllListingsAsync(Guid libraryAdminId);
        Task<ListingResponseDto?> UpdateListingAsync(Guid libraryAdminId , UpdateListingRequestDto dto);
    }
}
