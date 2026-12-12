using BookHub.Core.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IReadingSpaceRepository
    {
        Task<List<ReadingSpaceHub>> GetAllReadingSpacesAsync();
        Task<List<Booking>> GetBookingsByListingAndDateAsync(int listingId, DateOnly date);
        Task<BookingListed?> GetListingWithHubAsync(int listingId);
        Task<Booking> CreateBookingAsync(Booking booking);
    }
}
