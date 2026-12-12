using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class ReadingSpaceRepository : IReadingSpaceRepository
    {
        private readonly BookHubDbContext _context;

        public ReadingSpaceRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<List<ReadingSpaceHub>> GetAllReadingSpacesAsync()
        {
            return await _context.ReadingSpaceHubs
                .Include(r => r.Hub)
                    .ThenInclude(h => h.BookingListeds)
                .Include(r => r.Hub)
                    .ThenInclude(h => h.HubLocations)
                .ToListAsync();
        }

        public async Task<List<Booking>> GetBookingsByListingAndDateAsync(int listingId, DateOnly date)
        {
            return await _context.Bookings
                .Where(b => b.ListingId == listingId && b.Date == date)
                .ToListAsync();
        }

        public async Task<Booking> CreateBookingAsync(Booking booking)
        {
            _context.Bookings.Add(booking);
            await _context.SaveChangesAsync();

            return booking;
        }

        public async Task<BookingListed?> GetListingWithHubAsync(int listingId)
        {
            return await _context.BookingListeds
                .Include(bl => bl.Hub)
                    .ThenInclude(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(bl => bl.ListingId == listingId);
        }
    }
}
