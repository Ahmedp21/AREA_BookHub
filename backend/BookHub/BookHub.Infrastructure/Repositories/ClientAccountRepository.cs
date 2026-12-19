using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.DTOs.SellBook;
using BookHub.Core.DTOs.Transaction;
using BookHub.Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class ClientAccountRepository : IClientAccountRepository
    {
        private readonly BookHubDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public ClientAccountRepository(BookHubDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        private async Task<int> BookExist(string bookname, string authorname) // return 0 if book was not existing
        {
            return await _context.Books
            .Where(b => b.Title == bookname && b.Author == authorname)
            .Select(b => b.BookId)
            .FirstOrDefaultAsync(); // return 0 if null was sent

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

        public async Task UpdateRoomBookingAsync(
    int bookingId,
    RoomBookingRequestDTO request)
        {
            // 1. Get authenticated client ID
            var userId = _httpContextAccessor.HttpContext?
                .User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userId, out Guid clientId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            // 2. Find booking and verify ownership
            var booking = await _context.Bookings
                .FirstOrDefaultAsync(b =>
                    b.BookingId == bookingId &&
                    b.ClientId == clientId);

            if (booking == null)
                throw new KeyNotFoundException("Booking not found.");

            // 3. Verify hobby booking
            bool isHobbyBooking = await _context.HobbyBookings
                .AnyAsync(hb => hb.BookingId == bookingId);

            if (!isHobbyBooking)
                throw new InvalidOperationException(
                    "This is not a hobby room booking.");

            // 4. Check booking status
            if (booking.status != "Confirmed")
                throw new InvalidOperationException(
                    "Only confirmed bookings can be edited.");

            // 5. Check 72-hour restriction
            DateTime originalBookingStart = booking.Date.ToDateTime(
                booking.StartTime);

            if (originalBookingStart < DateTime.Now.AddHours(72))
                throw new InvalidOperationException(
                    "Bookings can only be edited at least 72 hours before their start time.");

            // 6. Validate new date and time
            if (request.Date.Date < DateTime.Today)
                throw new ArgumentException("Invalid booking date.");

            if (request.EndTime <= request.StartTime)
                throw new ArgumentException(
                    "End time must be after start time.");

            DateTime newBookingStart = request.Date.Date.Add(
                request.StartTime);

            if (newBookingStart < DateTime.Now.AddHours(72))
                throw new ArgumentException(
                    "The new booking must also be at least 72 hours away.");

            if (request.BookedPlaces <= 0)
                throw new ArgumentException(
                    "You must book at least one place.");

            // 7. Find the new listing
            var listing = await _context.BookingListeds
                .FirstOrDefaultAsync(l =>
                    l.ListingId == request.ListingId);

            if (listing == null || listing.Type != "Room")
                throw new KeyNotFoundException("Room listing not found.");

            if (listing.IsClosed)
                throw new InvalidOperationException(
                    "This listing is closed.");

            // 8. Find the room
            var room = await _context.Rooms
                .FirstOrDefaultAsync(r =>
                    r.HubId == listing.HubId &&
                    r.Name == listing.RoomName);

            if (room == null)
                throw new KeyNotFoundException("Room not found.");

            if (request.BookedPlaces > room.Capacity)
                throw new ArgumentException(
                    "Requested places exceed room capacity.");

            // 9. Convert date and time
            var date = DateOnly.FromDateTime(request.Date);
            var startTime = TimeOnly.FromTimeSpan(request.StartTime);
            var endTime = TimeOnly.FromTimeSpan(request.EndTime);

            // 10. Check room availability (excluding current booking)
            var alreadyBookedPlaces = await _context.Bookings
                .Where(b =>
                    b.BookingId != bookingId &&
                    b.status == "Confirmed" &&
                    b.ListingId == request.ListingId &&
                    b.Date == date &&
                    b.StartTime < endTime &&
                    b.EndTime > startTime)
                .SumAsync(b => (int?)b.BookedPlaces) ?? 0;

            if (alreadyBookedPlaces + request.BookedPlaces > room.Capacity)
                throw new InvalidOperationException(
                    "Not enough available places.");

            // 11. Validate equipment
            var equipmentIds = request.Equipments
                .Select(e => e.AvailableEquipmentId)
                .ToList();

            if (equipmentIds.Distinct().Count() != equipmentIds.Count)
                throw new ArgumentException(
                    "Duplicate equipment entries are not allowed.");

            if (request.Equipments.Any(e => e.Quantity <= 0))
                throw new ArgumentException(
                    "Equipment quantity must be greater than zero.");

            var availableEquipments = await _context.AvailableEquipments
                .Where(e =>
                    equipmentIds.Contains(e.AvailableEquipmentId) &&
                    e.HubId == listing.HubId)
                .ToListAsync();

            if (availableEquipments.Count != equipmentIds.Count)
                throw new KeyNotFoundException(
                    "Some requested equipment does not exist in this hub.");

            // 12. Calculate duration
            decimal durationHours =
                (decimal)(request.EndTime - request.StartTime).TotalHours;

            // 13. Calculate room price
            decimal totalPrice =
                room.PricePerHour * durationHours * request.BookedPlaces;

            // 14. Check equipment availability and calculate prices
            foreach (var requestedEquipment in request.Equipments)
            {
                var equipment = availableEquipments.First(e =>
                    e.AvailableEquipmentId ==
                    requestedEquipment.AvailableEquipmentId);

                var alreadyBooked = await _context.BookingIncludes
                    .Where(bi =>
                        bi.BookingId != bookingId &&
                        bi.AvailableEquipmentId == equipment.AvailableEquipmentId &&
                        bi.Booking.Booking.status == "Confirmed" &&
                        bi.Booking.Booking.Date == date &&
                        bi.Booking.Booking.StartTime < endTime &&
                        bi.Booking.Booking.EndTime > startTime &&
                        bi.Booking.Booking.Listing.HubId == listing.HubId)
                    .SumAsync(bi => (int?)bi.BookedQuantity) ?? 0;

                if (alreadyBooked + requestedEquipment.Quantity >
                    equipment.Quantity)
                {
                    throw new InvalidOperationException(
                        $"Not enough available quantity for equipment ID {equipment.AvailableEquipmentId}.");
                }

                totalPrice += equipment.PricePerHour *
                              requestedEquipment.Quantity *
                              durationHours;
            }

            // 15. Start transaction
            await using var transaction =
                await _context.Database.BeginTransactionAsync();

            try
            {
                // 16. Update main booking
                booking.ListingId = request.ListingId;
                booking.Date = date;
                booking.StartTime = startTime;
                booking.EndTime = endTime;
                booking.BookedPlaces = request.BookedPlaces;
                booking.TotalPrice = totalPrice;

                // 17. Remove old equipment selections
                var oldEquipmentBookings = await _context.BookingIncludes
                    .Where(bi => bi.BookingId == bookingId)
                    .ToListAsync();

                _context.BookingIncludes.RemoveRange(oldEquipmentBookings);

                // 18. Add new equipment selections
                var newEquipmentBookings = request.Equipments.Select(e =>
                    new BookingInclude
                    {
                        BookingId = bookingId,
                        AvailableEquipmentId = e.AvailableEquipmentId,
                        BookedQuantity = e.Quantity
                    });

                _context.BookingIncludes.AddRange(newEquipmentBookings);

                // 19. Save and commit
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task CancelRoomBookingAsync(int bookingId)
        {
            // 1. Get authenticated client ID
            var userId = _httpContextAccessor.HttpContext?
                .User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userId, out Guid clientId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            // 2. Find booking and verify ownership
            var booking = await _context.Bookings
                .FirstOrDefaultAsync(b =>
                    b.BookingId == bookingId &&
                    b.ClientId == clientId);

            if (booking == null)
                throw new KeyNotFoundException("Booking not found.");

            // 3. Verify that this is a hobby room booking
            bool isHobbyBooking = await _context.HobbyBookings
                .AnyAsync(hb => hb.BookingId == bookingId);

            if (!isHobbyBooking)
                throw new InvalidOperationException(
                    "This is not a hobby room booking.");

            // 4. Check booking status
            if (booking.status != "Confirmed")
                throw new InvalidOperationException(
                    "Only confirmed bookings can be cancelled.");

            // 5. Check the 72-hour restriction
            DateTime bookingStart = booking.Date.ToDateTime(
                booking.StartTime);

            if (bookingStart < DateTime.Now.AddHours(72))
                throw new InvalidOperationException(
                    "Bookings can only be cancelled at least 72 hours before their start time.");

            // 6. Cancel booking
            booking.status = "Cancelled";

            await _context.SaveChangesAsync();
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


        public async Task UpdateListedBookAsync(
            int listedBookId,
            EditListedBookDTO request)
        {
            // 1. Get the logged-in user's ID
            var userId = _httpContextAccessor.HttpContext?
                .User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userId, out Guid clientId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            // 2. Get the provider ID
            int providerId = await _context.Clients
                .Where(c => c.ClientId == clientId)
                .Select(c => c.ProviderId)
                .FirstOrDefaultAsync();

            if (providerId == 0)
                throw new UnauthorizedAccessException("Provider not found.");

            // 3. Find the listing and verify ownership
            var listedBook = await _context.ListedBooks
                .FirstOrDefaultAsync(lb =>
                    lb.ListedBookId == listedBookId &&
                    lb.ProviderId == providerId);

            if (listedBook == null)
                throw new KeyNotFoundException("Listing not found.");

            // 4. Start transaction
            await using var transaction =
                await _context.Database.BeginTransactionAsync();

            try
            {
                // 5. Check whether the submitted book already exists
                int bookId = await BookExist(
                    request.BookTitle,
                    request.AuthorName);

                Book book;

                if (bookId == 0)
                {
                    // Create a new book
                    book = new Book
                    {
                        Title = request.BookTitle,
                        Author = request.AuthorName,
                        Description = request.Description,
                        Url = request.URL,
                        DigitalOrPhysical = request.Format
                    };

                    _context.Books.Add(book);
                    await _context.SaveChangesAsync();

                    bookId = book.BookId;
                }
                else
                {
                    // Retrieve the existing book without modifying its details
                    book = await _context.Books
                        .Include(b => b.Categories)
                        .FirstAsync(b => b.BookId == bookId);
                }

                // 6. Find or create the requested category
                var category = await _context.BookCategories
                    .FirstOrDefaultAsync(c =>
                        c.CategoryName == request.BookCategory);

                if (category == null)
                {
                    category = new BookCategory
                    {
                        CategoryName = request.BookCategory,
                        Description = string.Empty
                    };

                    _context.BookCategories.Add(category);
                    await _context.SaveChangesAsync();
                }

                // Associate category only if it isn't already associated
                if (!book.Categories.Any(c =>
                    c.CategoryId == category.CategoryId))
                {
                    book.Categories.Add(category);
                }

                // 7. Update the listing
                listedBook.BookId = bookId;
                listedBook.Status = request.Status;
                listedBook.Price = request.SalePrice;
                listedBook.Quantity = request.Quantity;
                listedBook.RentCapability = request.RentCapability;
                listedBook.RentPricePerWeek = request.RentPricePerWeek;

                // 8. Save changes
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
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

        public async Task UpdateListedBookAsync(
    int listedBookId,
    SellBookRequestDTO request)
        {
            // 1. Get authenticated user
            var userId = _httpContextAccessor.HttpContext?
                .User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userId, out Guid clientId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            // 2. Get provider ID
            int providerId = await _context.Clients
                .Where(c => c.ClientId == clientId)
                .Select(c => c.ProviderId)
                .FirstOrDefaultAsync();

            if (providerId == 0)
                throw new UnauthorizedAccessException("User is not authenticated.");

            // 3. Find listing and verify ownership
            var listing = await _context.ListedBooks
                .Include(lb => lb.Book)
                    .ThenInclude(b => b.Categories)
                .FirstOrDefaultAsync(lb =>
                    lb.ListedBookId == listedBookId &&
                    lb.ProviderId == providerId);

            if (listing == null)
                throw new KeyNotFoundException("Listing not found.");

            // 4. Update Book information
            var book = listing.Book;

            book.Title = request.BookTitle;
            book.Author = request.AuthorName;
            book.Description = request.Description;
            book.Url = request.URL;
            book.DigitalOrPhysical = request.Format;

            // 5. Update Book category
            var category = await _context.BookCategories
                .FirstOrDefaultAsync(c =>
                    c.CategoryName == request.BookCategory);

            if (category == null)
                throw new KeyNotFoundException("Category not found.");

            book.Categories.Clear();
            book.Categories.Add(category);

            // 6. Update ListedBook information
            listing.Status = request.Status;
            listing.Price = request.SalePrice;
            listing.Quantity = request.Quantity;
            listing.RentCapability = request.RentCapability;
            listing.RentPricePerWeek = request.RentPricePerWeek;

            // 7. Save changes
            await _context.SaveChangesAsync();
        }


        // cancel reading space room 

        public async Task<bool> CancelBookingAsync(Guid clientId, int bookingId)
        {
            try
            {
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"EXEC sp_CancelReadingSpaceBooking @BookingId = {bookingId}, @ClientId = {clientId}"
                );
                return true;
            }
            catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 50001)
            {
                throw new KeyNotFoundException(ex.Message);
            }
            catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 50002 || ex.Number == 50003)
            {
                throw new InvalidOperationException(ex.Message);
            }
        }

        // reschedule reading space room

        public async Task<RescheduleBookingResponseDto> RescheduleReadingSpaceBookingAsync(
            Guid clientId,
            int bookingId,
            RescheduleBookingRequestDto dto)
        {
            var booking = await _context.Bookings
                .Include(b => b.Listing)
                    .ThenInclude(l => l.Hub)
                        .ThenInclude(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(b => b.BookingId == bookingId && b.ClientId == clientId)
                ?? throw new KeyNotFoundException("Booking not found.");

            if (booking.Listing.Hub.ReadingSpaceHub == null)
                throw new InvalidOperationException("This booking does not belong to a reading space.");

            if (!string.Equals(booking.status, "Confirmed", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Only confirmed bookings can be rescheduled.");

            var now = DateTime.Now;
            var oldStartDateTime = booking.Date.ToDateTime(booking.StartTime);

            if ((oldStartDateTime - now).TotalHours < 72)
                throw new InvalidOperationException("Bookings can only be rescheduled at least 72 hours before the start time.");

            var newStartDateTime = dto.NewDate.ToDateTime(dto.NewStartTime);
            if (newStartDateTime <= now)
                throw new InvalidOperationException("The new booking time must be in the future.");

            var newEndTime = dto.NewStartTime.AddHours(dto.DurationHours);
            if (newEndTime <= dto.NewStartTime)
                throw new InvalidOperationException("Duration exceeds the same day.");

            var targetListingId = dto.NewListingId ?? booking.ListingId;
            var newReadersCount = dto.ReadersCount ?? booking.BookedPlaces;

            BookingListed targetListing;
            if (targetListingId == booking.ListingId)
            {
                targetListing = booking.Listing;
            }
            else
            {
                targetListing = await _context.BookingListeds
                    .Include(bl => bl.Hub)
                        .ThenInclude(h => h.ReadingSpaceHub)
                    .FirstOrDefaultAsync(bl => bl.ListingId == targetListingId && bl.Hub.ReadingSpaceHub != null)
                    ?? throw new KeyNotFoundException("Selected reading space option was not found.");

                if (targetListing.IsClosed)
                    throw new InvalidOperationException("Selected slot is closed.");
            }

            var pricePerHour = targetListing.Hub.ReadingSpaceHub!.PricePerHour;
            var newTotalPrice = pricePerHour * dto.DurationHours * newReadersCount;

            try
            {
                await _context.Database.ExecuteSqlInterpolatedAsync($@"
            EXEC sp_RescheduleReadingSpaceBooking
                @BookingId = {bookingId},
                @ClientId = {clientId},
                @NewListingId = {targetListing.ListingId},
                @NewDate = {dto.NewDate},
                @NewStartTime = {dto.NewStartTime},
                @NewEndTime = {newEndTime},
                @NewReadersCount = {newReadersCount},
                @NewTotalPrice = {newTotalPrice}");
            }
            catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 50001)
            {
                throw new KeyNotFoundException(ex.Message);
            }
            catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 50002 || ex.Number == 50003)
            {
                throw new InvalidOperationException(ex.Message);
            }

            return new RescheduleBookingResponseDto
            {
                BookingId = booking.BookingId,
                HubName = targetListing.Hub.HubName,
                Date = dto.NewDate,
                StartTime = dto.NewStartTime,
                EndTime = newEndTime,
                TotalPrice = newTotalPrice
            };
        }



        // complete transaction 

        public async Task<CheckoutResponseDto> CheckoutCartAsync(Guid clientId, CheckoutRequestDto dto)
        {
            var purchaseItems = dto.Items
                .Where(i => string.Equals(i.Type, "Purchase", StringComparison.OrdinalIgnoreCase))
                .ToList();

            var rentItems = dto.Items
                .Where(i => string.Equals(i.Type, "Rent", StringComparison.OrdinalIgnoreCase))
                .ToList();

            if (purchaseItems.Count + rentItems.Count != dto.Items.Count)
                throw new InvalidOperationException("Each item type must be either 'Purchase' or 'Rent'.");

            var listedBookIds = dto.Items.Select(i => i.ListedBookId).Distinct().ToList();
            var listedBooks = await _context.ListedBooks
                .Include(lb => lb.Book)
                .Where(lb => listedBookIds.Contains(lb.ListedBookId))
                .ToDictionaryAsync(lb => lb.ListedBookId);

            foreach (var id in listedBookIds)
            {
                if (!listedBooks.ContainsKey(id))
                    throw new KeyNotFoundException($"Listed book with ID {id} was not found.");
            }

            await using var dbTransaction = await _context.Database.BeginTransactionAsync();

            try
            {
                int? createdOrderId = null;
                var createdRentIds = new List<int>();
                decimal grandTotalPrice = 0m;
                int totalItemsCount = 0;

                // 1. Handle Purchase items: SP creates Order + Transaction, then EF inserts OrderItems
                if (purchaseItems.Count > 0)
                {
                    decimal purchaseTotal = 0m;
                    int totalQuantity = 0;

                    foreach (var item in purchaseItems)
                    {
                        if (item.Quantity < 1)
                            throw new InvalidOperationException($"Quantity for listed book {item.ListedBookId} must be at least 1.");

                        var listedBook = listedBooks[item.ListedBookId];
                        listedBook.Quantity -= item.Quantity;
                        purchaseTotal += listedBook.Price * item.Quantity;
                        totalQuantity += item.Quantity;
                    }
                        
                    var orderIdParam = new Microsoft.Data.SqlClient.SqlParameter
                    {
                        ParameterName = "@NewOrderId",
                        SqlDbType = System.Data.SqlDbType.Int,
                        Direction = System.Data.ParameterDirection.Output
                    };

                    await _context.Database.ExecuteSqlRawAsync(
                        "EXEC sp_CreatePurchaseOrder @ClientId, @ItemCount, @PaymentMethod, @TotalPrice, @NewOrderId OUTPUT",
                        new Microsoft.Data.SqlClient.SqlParameter("@ClientId", clientId),
                        new Microsoft.Data.SqlClient.SqlParameter("@ItemCount", totalQuantity),
                        new Microsoft.Data.SqlClient.SqlParameter("@PaymentMethod", dto.PaymentMethod),
                        new Microsoft.Data.SqlClient.SqlParameter("@TotalPrice", purchaseTotal),
                        orderIdParam
                    );

                    int newOrderId = (int)orderIdParam.Value;

                    foreach (var item in purchaseItems)
                    {
                        _context.OrderItems.Add(new OrderItem
                        {
                            OrderId = newOrderId,
                            ListedBookId = item.ListedBookId,
                            Quantity = item.Quantity
                        });
                    }

                    createdOrderId = newOrderId;
                    grandTotalPrice += purchaseTotal;
                    totalItemsCount += totalQuantity;
                }

                // 2. Handle Rent items: Rent table only
                if (rentItems.Count > 0)
                {
                    foreach (var item in rentItems)
                    {
                        if (!item.StartDate.HasValue || !item.EndDate.HasValue)
                            throw new InvalidOperationException($"StartDate and EndDate are required for rental item {item.ListedBookId}.");

                        if (item.EndDate.Value <= item.StartDate.Value)
                            throw new InvalidOperationException($"EndDate must be after StartDate for rental item {item.ListedBookId}.");

                        var listedBook = listedBooks[item.ListedBookId];
                        var days = item.EndDate.Value.DayNumber - item.StartDate.Value.DayNumber;
                        var weeks = (int)Math.Ceiling(days / 7.0);

                        var weeklyPrice = listedBook.RentPricePerWeek;
                        var rentTotal = weeklyPrice * weeks;
                        listedBook.Quantity -= item.Quantity;

                        var rent = new Rent
                        {
                            ClientId = clientId,
                            ListedBookId = listedBook.ListedBookId,
                            StartDate = item.StartDate.Value,
                            EndDate = item.EndDate.Value,
                            WeeklyPrice = weeklyPrice,
                            TotalPrice = rentTotal,
                            Status = listedBook.Book.DigitalOrPhysical == "Physical" ? "Pending" : "Active",
                            PaymentMethod = dto.PaymentMethod
                        };

                        _context.Rents.Add(rent);
                        await _context.SaveChangesAsync(); // Generate RentId

                        createdRentIds.Add(rent.RentId);
                        grandTotalPrice += rentTotal;
                        totalItemsCount += 1;
                    }
                }

                await _context.SaveChangesAsync();
                await dbTransaction.CommitAsync();

                return new CheckoutResponseDto
                {
                    OrderId = createdOrderId,
                    RentIds = createdRentIds,
                    PaymentMethod = dto.PaymentMethod,
                    TotalItems = totalItemsCount,
                    TotalPrice = grandTotalPrice
                };
            }
            catch
            {
                await dbTransaction.RollbackAsync();
                throw;
            }
        }

    }
}