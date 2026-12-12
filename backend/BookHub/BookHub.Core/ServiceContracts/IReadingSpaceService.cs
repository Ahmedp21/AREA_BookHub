using BookHub.Core.DTOs.ReadingSpaces;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface IReadingSpaceService
    {
        Task<List<ReadingSpaceResponseDto>> GetAllReadingSpacesAsync();
        Task<List<BookedSlotDto>> GetBookedSlotsAsync(int listingId, DateOnly date);
        Task<BookingConfirmationDto> CreateBookingAsync(Guid clientId , CreateReadingSpaceBookingDto dto);
    }
}
