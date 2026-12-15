using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BookHub.Infrastructure.Repositories
{
    public class ClientAccountRepository: IClientAccountRepository
    {
        private readonly BookHubDbContext _context;

        public ClientAccountRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<AllClientBookingDTO> GetClientBookingsAsync(Guid clientId)
        {
            // 1. Reading Space Bookings
            var readingSpaces = await _context.Bookings
                .Where(b =>
                    b.ClientId == clientId &&
                    b.NormalBooking != null)
                .OrderByDescending(b => b.Date)
                .ThenByDescending(b => b.StartTime)
                .Select(b => new ClientBookingDTO
                {
                    BookingId = b.BookingId,
                    HubName = b.Listing.Hub.HubName,
                    RoomName = null,
                    Status = b.status,
                    TotalPrice = b.TotalPrice,
                    Date = b.Date,
                    StartTime = b.StartTime,
                    EndTime = b.EndTime,
                    BookedPlaces = b.BookedPlaces
                })
                .ToListAsync();

            // 2. Hobby Room Bookings
            var hobbyRooms = await _context.Bookings
                .Where(b =>
                    b.ClientId == clientId &&
                    b.HobbyBooking != null)
                .OrderByDescending(b => b.Date)
                .ThenByDescending(b => b.StartTime)
                .Select(b => new ClientBookingDTO
                {
                    BookingId = b.BookingId,
                    HubName = b.Listing.Hub.HubName,
                    RoomName = b.Listing.RoomName,
                    Status = b.status,
                    TotalPrice = b.TotalPrice,
                    Date = b.Date,
                    StartTime = b.StartTime,
                    EndTime = b.EndTime,
                    BookedPlaces = b.BookedPlaces
                })
                .ToListAsync();

            // 3. Calculate Cancellation Eligibility
            var cancellationDeadline = DateTime.Now.AddHours(72);

            foreach (var booking in readingSpaces.Concat(hobbyRooms))
            {
                var bookingStart = booking.Date.ToDateTime(booking.StartTime);

                booking.CanCancel =
                    booking.Status == "Confirmed" &&
                    bookingStart >= cancellationDeadline;
            }

            // 4. Return Result
            return new AllClientBookingDTO
            {
                ReadingSpacesCount = readingSpaces.Count,
                HobbyRoomsCount = hobbyRooms.Count,

                ReadingSpaces = readingSpaces,
                HobbyRooms = hobbyRooms
            };
        }

        public async Task<ClientMyListingsDTO> GetMyListingsAsync(
    Guid clientId,
    string? status,
    string? search)
        {
            // 1. Get all listings belonging to this client
            var clientListings = _context.ListedBooks
                .Where(lb => lb.Provider.Client != null &&
                             lb.Provider.Client.ClientId == clientId);

            // 2. Calculate statistics (independent of search and selected tab)
            var availableListings = await clientListings
                .CountAsync(lb => lb.Status == "Active" && lb.Quantity > 0);

            var copiesInStock = await clientListings
                .SumAsync(lb => (int?)lb.Quantity) ?? 0;

            var rentableListings = await clientListings
                .CountAsync(lb => lb.RentCapability);

            // 3. Apply status filter
            var query = clientListings;

            if (!string.IsNullOrWhiteSpace(status))
            {
                switch (status.Trim().ToLower())
                {
                    case "available":
                        query = query.Where(lb =>
                            lb.Status == "Active" && lb.Quantity > 0);
                        break;

                    case "paused":
                        query = query.Where(lb => lb.Status == "Unlisted");
                        break;

                    case "all":
                        break;

                    default:
                        throw new ArgumentException("Invalid listing status.");
                }
            }

            // 4. Apply search filter
            if (!string.IsNullOrWhiteSpace(search))
            {
                search = search.Trim();

                // Support IDs such as UL-8532 and plain numeric IDs
                var idSearch = search.StartsWith(
                    "UL-", StringComparison.OrdinalIgnoreCase)
                    ? search.Substring(3)
                    : search;

                if (int.TryParse(idSearch, out int listedBookId))
                {
                    query = query.Where(lb =>
                        lb.Book.Title.Contains(search) ||
                        lb.Book.Author.Contains(search) ||
                        lb.ListedBookId == listedBookId);
                }
                else
                {
                    query = query.Where(lb =>
                        lb.Book.Title.Contains(search) ||
                        lb.Book.Author.Contains(search));
                }
            }

            // 5. Retrieve listings
            var listings = await query
                .OrderByDescending(lb => lb.ListedBookId)
                .Select(lb => new ClientListedBookDTO
                {
                    ListedBookId = lb.ListedBookId,
                    Title = lb.Book.Title,
                    Author = lb.Book.Author,
                    Description = lb.Book.Description,
                    Format = lb.Book.DigitalOrPhysical,
                    Status = lb.Quantity == 0
                        ? "Out of Stock"
                        : lb.Status == "Unlisted"
                            ? "Paused"
                            : "Available",
                    Quantity = lb.Quantity,
                    Price = lb.Price,
                    RentCapability = lb.RentCapability,
                    RentPricePerWeek = lb.RentPricePerWeek
                })
                .ToListAsync();

            // 6. Return result
            return new ClientMyListingsDTO
            {
                AvailableListings = availableListings,
                CopiesInStock = copiesInStock,
                RentableListings = rentableListings,
                Listings = listings
            };
        }

        public async Task<bool> UpdateListingStatusAsync(
    Guid clientId,
    int listedBookId,
    string status)
        {
            if (status != "Active" && status != "Unlisted")
                throw new ArgumentException("Invalid listing status.");

            var listing = await _context.ListedBooks
                .FirstOrDefaultAsync(lb =>
                    lb.ListedBookId == listedBookId &&
                    lb.Provider.Client != null &&
                    lb.Provider.Client.ClientId == clientId);

            if (listing == null)
                return false;

            if (status == "Active" && listing.Quantity <= 0)
                throw new InvalidOperationException(
                    "Cannot activate a listing with zero stock.");

            listing.Status = status;

            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> DeleteListingAsync(
    Guid clientId,
    int listedBookId)
        {
            var listing = await _context.ListedBooks
                .FirstOrDefaultAsync(lb =>
                    lb.ListedBookId == listedBookId &&
                    lb.Provider.Client != null &&
                    lb.Provider.Client.ClientId == clientId);

            if (listing == null)
                return false;

            // Check order history
            bool hasOrders = await _context.OrderItems
                .AnyAsync(oi => oi.ListedBookId == listedBookId);

            // Check rental history
            bool hasRents = await _context.Rents
                .AnyAsync(r => r.ListedBookId == listedBookId);

            if (hasOrders || hasRents)
                throw new InvalidOperationException(
                    "This listing cannot be deleted because it has existing order or rental history.");

            _context.ListedBooks.Remove(listing);

            await _context.SaveChangesAsync();

            return true;
        }


    }
}
