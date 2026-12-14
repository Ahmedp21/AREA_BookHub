using BookHub.Core.DTOs.Library_Admin.Listings;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IListingRepository
    {
        Task<List<ListingResponseDto>> GetAllListingAsync(Guid libraryAdminId);
        Task<ListingResponseDto?> UpdateListingAsync(Guid libraryAdminId,
            UpdateListingRequestDto dto);
    }
}
