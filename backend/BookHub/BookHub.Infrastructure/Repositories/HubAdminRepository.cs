using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.DTOs.Hub_Admin;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BookHub.Infrastructure.Repositories
{
    public class HubAdminRepository :IHubAdminRepository
    {
        private readonly BookHubDbContext _context;
        private const int LowEquipmentThreshold = 3;

        public HubAdminRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<List<AttachedHubDTO>> GetAttachedHubsAsync(Guid userId)
        {
            return await _context.Hubs
                .Where(h => h.HubAdminId == userId)
                .Select(h => new AttachedHubDTO
                {
                    HubId = h.HubId,
                    HubName = h.HubName
                })
                .ToListAsync();
        }
        public async Task<HubProfileDTO> GetHubProfileAsync(
    int hubId,
    Guid userId)
        {
            var hub = await _context.Hubs
                .Include(h => h.HubLocations)
                .Include(h => h.HubAdmin)
                    .ThenInclude(ha => ha.User)
                .FirstOrDefaultAsync(h =>
                    h.HubId == hubId &&
                    h.HubAdminId == userId);

            if (hub == null)
                throw new Exception("Hub not found or you don't have access to it.");

            var admin = hub.HubAdmin.User;

            return new HubProfileDTO
            {
                HubId = hub.HubId,
                HubName = hub.HubName,
                Phone = hub.Phone,
                OpeningHours = hub.OpeningHours,

                Locations = hub.HubLocations
                    .Select(l => l.Location)
                    .ToList(),

                AdministratorDetails = new HubAdministratorDetailsDTO
                {
                    Name = $"{admin.Fname} {admin.Lname}",
                    Phone = admin.PhoneNumber,
                    Address = admin.Street,
                    City = admin.City,
                    Email = admin.Email,
                    Username = admin.UserName,
                    RegistrationDate = admin.RegistrationDate,
                    AccountStatus = admin.AccountStatus
                }
            };
        }

        public async Task UpdateHubProfileAsync(
        int hubId,
        Guid userId,
        UpdateHubProfileDTO request)
        {
            var hub = await _context.Hubs
                .Include(h => h.HubLocations)
                .FirstOrDefaultAsync(h =>
                    h.HubId == hubId &&
                    h.HubAdminId == userId);

            if (hub == null)
                throw new Exception("Hub not found or you do not have permission to update it.");

            // 1. Update basic hub information
            hub.HubName = request.HubName;
            hub.Phone = request.Phone;
            hub.OpeningHours = request.OpeningHours;

            // 2. Remove the old locations
            _context.HubLocations.RemoveRange(hub.HubLocations);

            // 3. Add the new locations
            foreach (var location in request.Locations.Distinct())
            {
                hub.HubLocations.Add(new HubLocation
                {
                    HubId = hubId,
                    Location = location
                });
            }

            // 4. Save changes
            await _context.SaveChangesAsync();
        }


        // ROOMS
        public async Task<List<HubRoomDTO>> GetHubRoomsAsync(
        int hubId,
        Guid userId)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission to access it.");

            // 2. Retrieve hub rooms
            return await _context.Rooms
                .Where(r => r.HubId == hubId)
                .Select(r => new HubRoomDTO
                {
                    RoomName = r.Name,
                    Capacity = r.Capacity,
                    PricePerHour = r.PricePerHour
                })
                .ToListAsync();
        }

        public async Task AddRoomAsync(
        int hubId,
        Guid userId,
        AddRoomDTO request)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission to add rooms.");

            // 2. Validate input
            if (string.IsNullOrWhiteSpace(request.RoomName))
                throw new Exception("Room name is required.");

            if (request.Capacity <= 0)
                throw new Exception("Room capacity must be greater than zero.");

            if (request.PricePerHour < 0)
                throw new Exception("Room price cannot be negative.");

            // 3. Check duplicate room name within this hub
            var roomExists = await _context.Rooms
                .AnyAsync(r => r.HubId == hubId &&
                               r.Name == request.RoomName);

            if (roomExists)
                throw new Exception("A room with this name already exists in this hub.");

            // 4. Create room
            var room = new Room
            {
                HubId = hubId,
                Name = request.RoomName.Trim(),
                Capacity = request.Capacity,
                PricePerHour = request.PricePerHour
            };

            _context.Rooms.Add(room);

            // 5. Save
            await _context.SaveChangesAsync();
        }

        public async Task UpdateRoomAsync(
    int hubId,
    Guid userId,
    string roomName,
    UpdateRoomDTO request)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission to update rooms.");

            // 2. Validate input
            if (request.Capacity <= 0)
                throw new Exception("Room capacity must be greater than zero.");

            if (request.PricePerHour < 0)
                throw new Exception("Room price cannot be negative.");

            // 3. Find the room using its composite key
            var room = await _context.Rooms
                .FirstOrDefaultAsync(r =>
                    r.HubId == hubId &&
                    r.Name == roomName);

            if (room == null)
                throw new Exception("Room not found.");

            // 4. Update room details
            room.Capacity = request.Capacity;
            room.PricePerHour = request.PricePerHour;

            // 5. Save changes
            await _context.SaveChangesAsync();
        }

        public async Task DeleteRoomAsync(
    int hubId,
    Guid userId,
    string roomName)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Find the room
            var room = await _context.Rooms
                .FirstOrDefaultAsync(r =>
                    r.HubId == hubId &&
                    r.Name == roomName);

            if (room == null)
                throw new Exception("Room not found.");

            // 3. Get all listings belonging to this room
            var listings = await _context.BookingListeds
                .Where(bl => bl.HubId == hubId &&
                             bl.RoomName == roomName)
                .ToListAsync();

            // 4. Check whether the room has future confirmed bookings
            var today = DateOnly.FromDateTime(DateTime.Today);

            var hasFutureBookings = await _context.BookingListeds
                .Where(bl => bl.HubId == hubId &&
                             bl.RoomName == roomName)
                .AnyAsync(bl => bl.Bookings.Any(b =>
                    b.Date >= today &&
                    b.status == "Confirmed"));

            if (hasFutureBookings)
                throw new Exception(
                    "Cannot delete this room because it has upcoming reservations.");

            // 5. Delete unused listings
            _context.BookingListeds.RemoveRange(listings);

            // 6. Delete the room
            _context.Rooms.Remove(room);

            // 7. Save changes
            await _context.SaveChangesAsync();
        }


        ////// 3 /////////

        public async Task<List<HobbyCategoryDTO>> GetAllCategoriesAsync()
        {
            return await _context.HobbyCategories
                .Select(c => new HobbyCategoryDTO
                {
                    CategoryId = c.CategoryId,
                    CategoryName = c.Name,
                    Description = c.Description
                })
                .ToListAsync();
        }

        public async Task<List<HobbyCategoryDTO>> GetHubCategoriesAsync(
        int hubId,
        Guid userId)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Retrieve the hub's categories
            return await _context.HobbyHubs
                .Where(hh => hh.HubId == hubId)
                .SelectMany(hh => hh.Categories)
                .Select(c => new HobbyCategoryDTO
                {
                    CategoryId = c.CategoryId,
                    CategoryName = c.Name,
                    Description = c.Description
                })
                .ToListAsync();
        }

        public async Task AttachCategoryAsync(
    int hubId,
    Guid userId,
    int categoryId)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Find the HobbyHub
            var hobbyHub = await _context.HobbyHubs
                .Include(hh => hh.Categories)
                .FirstOrDefaultAsync(hh => hh.HubId == hubId);

            if (hobbyHub == null)
                throw new Exception("Hobby hub not found.");

            // 3. Find the category
            var category = await _context.HobbyCategories
                .FirstOrDefaultAsync(c => c.CategoryId == categoryId);

            if (category == null)
                throw new Exception("Category not found.");

            // 4. Check whether already attached
            var alreadyAttached = hobbyHub.Categories
                .Any(c => c.CategoryId == categoryId);

            if (alreadyAttached)
                throw new Exception("This category is already attached to the hub.");

            // 5. Attach category
            hobbyHub.Categories.Add(category);

            // 6. Save changes
            await _context.SaveChangesAsync();
        }

        public async Task DetachCategoryAsync(
    int hubId,
    Guid userId,
    int categoryId)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Find the HobbyHub and load its categories
            var hobbyHub = await _context.HobbyHubs
                .Include(hh => hh.Categories)
                .FirstOrDefaultAsync(hh => hh.HubId == hubId);

            if (hobbyHub == null)
                throw new Exception("Hobby hub not found.");

            // 3. Find the attached category
            var category = hobbyHub.Categories
                .FirstOrDefault(c => c.CategoryId == categoryId);

            if (category == null)
                throw new Exception("This category is not attached to the hub.");

            // 4. Remove the relationship
            hobbyHub.Categories.Remove(category);

            // 5. Save changes
            await _context.SaveChangesAsync();
        }

        public async Task<int> CreateCategoryAsync(CreateCategoryDTO request)
        {
            // 1. Validate category name
            if (string.IsNullOrWhiteSpace(request.CategoryName))
                throw new Exception("Category name is required.");

            var categoryName = request.CategoryName.Trim();

            // 2. Check for duplicate category
            var categoryExists = await _context.HobbyCategories
                .AnyAsync(c => c.Name.ToLower() == categoryName.ToLower());

            if (categoryExists)
                throw new Exception("This category already exists.");

            // 3. Create category
            var category = new HobbyCategory
            {
                Name = categoryName,
                Description = request.Description?.Trim()
            };

            _context.HobbyCategories.Add(category);

            // 4. Save changes
            await _context.SaveChangesAsync();

            // 5. Return generated CategoryId
            return category.CategoryId;
        }

        ///////4//////////

        public async Task<List<EquipmentNameDTO>> GetEquipmentNamesAsync()
        {
            return await _context.Equipment
                .Select(e => new EquipmentNameDTO
                {
                    EquipmentId = e.EquipmentId,
                    Name = e.Name
                })
                .OrderBy(e => e.Name)
                .ToListAsync();
        }
        public async Task<List<AvailableEquipmentDTO>> GetAvailableEquipmentsAsync(
        int hubId,
        Guid userId)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Get current date and time
            var today = DateOnly.FromDateTime(DateTime.Now);
            var currentTime = TimeOnly.FromDateTime(DateTime.Now);

            // 3. Retrieve equipment and calculate availability
            return await _context.AvailableEquipments
                .Where(ae => ae.HubId == hubId)
                .Select(ae => new AvailableEquipmentDTO
                {
                    AvailableEquipmentId = ae.AvailableEquipmentId,
                    EquipmentId = ae.EquipmentId,
                    EquipmentName = ae.Equipment.Name,
                    Quantity = ae.Quantity,
                    PricePerHour = ae.PricePerHour,

                    BookedQuantity = ae.BookingIncludes
                        .Where(bi =>
                            bi.Booking.Booking.Date == today &&
                            bi.Booking.Booking.StartTime <= currentTime &&
                            bi.Booking.Booking.EndTime > currentTime &&
                            bi.Booking.Booking.status == "Confirmed")
                        .Sum(bi => (int?)bi.BookedQuantity) ?? 0,

                    FreeNow = ae.Quantity -
                        (ae.BookingIncludes
                            .Where(bi =>
                                bi.Booking.Booking.Date == today &&
                                bi.Booking.Booking.StartTime <= currentTime &&
                                bi.Booking.Booking.EndTime > currentTime &&
                                bi.Booking.Booking.status == "Confirmed")
                            .Sum(bi => (int?)bi.BookedQuantity) ?? 0)
                })
                .ToListAsync();
        }
        public async Task<int> AddEquipmentAsync(
    int hubId,
    Guid userId,
    AddEquipmentDTO request)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Verify that this is a HobbyHub
            var hobbyHubExists = await _context.HobbyHubs
                .AnyAsync(hh => hh.HubId == hubId);

            if (!hobbyHubExists)
                throw new Exception("This hub is not a HobbyHub.");

            // 3. Validate quantity and price
            if (request.Quantity <= 0)
                throw new Exception("Equipment quantity must be greater than zero.");

            if (request.PricePerHour < 0)
                throw new Exception("Equipment price cannot be negative.");

            // 4. Check whether equipment exists
            var equipmentExists = await _context.Equipment
                .AnyAsync(e => e.EquipmentId == request.EquipmentId);

            if (!equipmentExists)
                throw new Exception("Equipment not found.");

            // 5. Check whether equipment is already registered in this hub
            var alreadyExists = await _context.AvailableEquipments
                .AnyAsync(ae => ae.HubId == hubId &&
                                ae.EquipmentId == request.EquipmentId);

            if (alreadyExists)
                throw new Exception("This equipment already exists in the hub inventory.");

            // 6. Create AvailableEquipment
            var availableEquipment = new AvailableEquipment
            {
                HubId = hubId,
                EquipmentId = request.EquipmentId,
                Quantity = request.Quantity,
                PricePerHour = request.PricePerHour
            };

            _context.AvailableEquipments.Add(availableEquipment);

            // 7. Save changes
            await _context.SaveChangesAsync();

            return availableEquipment.AvailableEquipmentId;
        }

        public async Task UpdateEquipmentAsync(
    int availableEquipmentId,
    Guid userId,
    UpdateEquipmentDTO request)
        {
            // 1. Find the equipment
            var availableEquipment = await _context.AvailableEquipments
                .Include(ae => ae.BookingIncludes)
                    .ThenInclude(bi => bi.Booking)
                        .ThenInclude(hb => hb.Booking)
                .FirstOrDefaultAsync(ae =>
                    ae.AvailableEquipmentId == availableEquipmentId);

            if (availableEquipment == null)
                throw new Exception("Equipment not found.");

            // 2. Verify ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == availableEquipment.HubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("You do not have permission to update this equipment.");

            // 3. Validate the request
            if (request.Quantity <= 0)
                throw new Exception("Equipment quantity must be greater than zero.");

            if (request.PricePerHour < 0)
                throw new Exception("Equipment price cannot be negative.");

            // 4. Get confirmed bookings that have not ended yet
            var now = DateTime.Now;
            var today = DateOnly.FromDateTime(now);
            var currentTime = TimeOnly.FromDateTime(now);

            var bookings = availableEquipment.BookingIncludes
                .Select(bi => new
                {
                    Date = bi.Booking.Booking.Date,
                    StartTime = bi.Booking.Booking.StartTime,
                    EndTime = bi.Booking.Booking.EndTime,
                    Quantity = bi.BookedQuantity,
                    Status = bi.Booking.Booking.status
                })
                .Where(b =>
                    b.Status == "Confirmed" &&
                    (b.Date > today ||
                     (b.Date == today && b.EndTime > currentTime)))
                .ToList();

            // 5. Calculate the maximum simultaneously reserved quantity
            var maxBookedQuantity = 0;

            foreach (var dayBookings in bookings.GroupBy(b => b.Date))
            {
                var events = dayBookings
                    .SelectMany(b => new[]
                    {
                new { Time = b.StartTime, Change = b.Quantity },
                new { Time = b.EndTime, Change = -b.Quantity }
                    })
                    .OrderBy(e => e.Time)
                    .ThenBy(e => e.Change)
                    .ToList();

                var currentBookedQuantity = 0;

                foreach (var e in events)
                {
                    currentBookedQuantity += e.Change;

                    maxBookedQuantity = Math.Max(
                        maxBookedQuantity,
                        currentBookedQuantity);
                }
            }

            if (request.Quantity < maxBookedQuantity)
                throw new Exception(
                    $"Cannot reduce quantity below {maxBookedQuantity}. " +
                    "Some equipment is already reserved.");

            // 6. Update equipment
            availableEquipment.Quantity = request.Quantity;
            availableEquipment.PricePerHour = request.PricePerHour;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteEquipmentAsync( // admin will not be able to delete an equip if it has a booking
    int availableEquipmentId,
    Guid userId)
        {
            // 1. Find the equipment
            var availableEquipment = await _context.AvailableEquipments
                .FirstOrDefaultAsync(ae =>
                    ae.AvailableEquipmentId == availableEquipmentId);

            if (availableEquipment == null)
                throw new Exception("Equipment not found.");

            // 2. Verify ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == availableEquipment.HubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("You do not have permission to delete this equipment.");

            // 3. Check whether it has any booking history
            var hasBookings = await _context.BookingIncludes
                .AnyAsync(bi =>
                    bi.AvailableEquipmentId == availableEquipmentId);

            if (hasBookings)
                throw new Exception(
                    "Cannot delete this equipment because it is referenced by bookings.");

            // 4. Delete equipment
            _context.AvailableEquipments.Remove(availableEquipment);

            await _context.SaveChangesAsync();
        }

        public async Task<List<HubListingDTO>> GetHubListingsAsync(
    int hubId,
    Guid userId)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Retrieve listings
            var listings = await _context.BookingListeds
                .Where(bl => bl.HubId == hubId)
                .Select(bl => new HubListingDTO
                {
                    ListingId = bl.ListingId,
                    HubId = bl.HubId,
                    RoomName = bl.RoomName ?? string.Empty,
                    Date = bl.Date.ToDateTime(TimeOnly.MinValue),
                    AvailablePlaces = bl.AvailablePlaces,

                    Price = _context.Rooms
                        .Where(r => r.HubId == bl.HubId &&
                                    r.Name == bl.RoomName)
                        .Select(r => r.PricePerHour)
                        .FirstOrDefault(),

                    IsClosed = bl.IsClosed
                })
                .ToListAsync();

            return listings;
        }

        public async Task UpdateListingAsync(
    int listingId,
    Guid userId,
    UpdateListingDTO request)
        {
            // 1. Find listing
            var listing = await _context.BookingListeds
                .FirstOrDefaultAsync(bl => bl.ListingId == listingId);

            if (listing == null)
                throw new Exception("Listing not found.");

            // 2. Verify ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == listing.HubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("You do not have permission to update this listing.");

            // 3. Validate request
            if (request.AvailablePlaces <= 0)
                throw new Exception("Available places must be greater than zero.");

            if (request.Price < 0)
                throw new Exception("Price cannot be negative.");

            if (request.Date < DateOnly.FromDateTime(DateTime.Today))
                throw new Exception("Listing date cannot be in the past.");

            // 4. Calculate already booked places
            var bookedPlaces = await _context.Bookings
                .Where(b => b.ListingId == listingId &&
                            b.status == "Confirmed")
                .SumAsync(b => (int?)b.BookedPlaces) ?? 0;

            if (request.AvailablePlaces < bookedPlaces)
                throw new Exception(
                    $"Cannot reduce available places below {bookedPlaces}. " +
                    "These places are already booked.");

            // 5. Find associated room
            var room = await _context.Rooms
                .FirstOrDefaultAsync(r =>
                    r.HubId == listing.HubId &&
                    r.Name == listing.RoomName);

            if (room == null)
                throw new Exception("Associated room not found.");

            // 6. Update listing and room
            listing.AvailablePlaces = request.AvailablePlaces;
            room.PricePerHour = request.Price;
            listing.Date = request.Date;

            await _context.SaveChangesAsync();
        }
        public async Task CloseListingAsync(
        int listingId,
        Guid userId)
        {
            // 1. Find listing
            var listing = await _context.BookingListeds
                .FirstOrDefaultAsync(bl => bl.ListingId == listingId);

            if (listing == null)
                throw new Exception("Listing not found.");

            // 2. Verify ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == listing.HubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("You do not have permission to close this listing.");

            // 3. Check for confirmed bookings
            var hasConfirmedBookings = await _context.Bookings
                .AnyAsync(b => b.ListingId == listingId &&
                               b.status == "Confirmed");

            if (hasConfirmedBookings)
                throw new Exception(
                    "Cannot close this listing because it has confirmed bookings.");

            // 4. Delete listing
            listing.IsClosed = true;
            await _context.SaveChangesAsync();
        }
        public async Task OpenListingAsync(
        int listingId,
        Guid userId)
        {
            // 1. Find listing
            var listing = await _context.BookingListeds
                .FirstOrDefaultAsync(bl => bl.ListingId == listingId);

            if (listing == null)
                throw new Exception("Listing not found.");

            // 2. Verify ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == listing.HubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("You do not have permission to open this listing.");

            if (listing.Date < DateOnly.FromDateTime(DateTime.Today))
                throw new Exception("Cannot reopen a listing with a past date.");
            // 3. Open listing
            listing.IsClosed = false;

            await _context.SaveChangesAsync();
        }
        public async Task<int> AddSlotAsync(
    int hubId,
    Guid userId,
    AddSlotDTO request)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Verify HobbyHub
            var hobbyHubExists = await _context.HobbyHubs
                .AnyAsync(hh => hh.HubId == hubId);

            if (!hobbyHubExists)
                throw new Exception("This hub is not a HobbyHub.");

            // 3. Validate request
            if (request.Date.Date < DateTime.Today)
                throw new Exception("Cannot create a listing for a past date.");

            if (request.AvailablePlaces <= 0)
                throw new Exception("Available places must be greater than zero.");

            if (request.Price < 0)
                throw new Exception("Price cannot be negative.");

            if (string.IsNullOrWhiteSpace(request.RoomName))
                throw new Exception("Room name is required.");

            // 4. Find room belonging to this hub
            var room = await _context.Rooms
                .FirstOrDefaultAsync(r =>
                    r.HubId == hubId &&
                    r.Name == request.RoomName.Trim());

            if (room == null)
                throw new Exception("Room not found in this hub.");

            if (request.AvailablePlaces > room.Capacity)
                throw new Exception("Available places cannot exceed room capacity.");

            // 5. Check for duplicate listing
            var date = DateOnly.FromDateTime(request.Date);

            var listingExists = await _context.BookingListeds
                .AnyAsync(bl =>
                    bl.HubId == hubId &&
                    bl.RoomName == room.Name &&
                    bl.Date == date);

            if (listingExists)
                throw new Exception(
                    "A listing for this room already exists on this date.");

            // 6. Update room price
            room.PricePerHour = request.Price;

            // 7. Create listing
            var listing = new BookingListed
            {
                HubId = hubId,
                RoomName = room.Name,
                Type = "Room",
                Date = date,
                AvailablePlaces = request.AvailablePlaces
            };

            _context.BookingListeds.Add(listing);

            // 8. Save and return generated ID
            await _context.SaveChangesAsync();

            return listing.ListingId;
        }

        public async Task<List<HubReservationDTO>> GetHubReservationsAsync(
    int hubId,
    Guid userId,
    ReservationFilterDTO filter)
        {
            // 1. Verify hub ownership
            var hubExists = await _context.Hubs
                .AnyAsync(h => h.HubId == hubId &&
                               h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you do not have permission.");

            // 2. Get bookings belonging to this hub
            var query = _context.Bookings
                .Where(b => b.Listing.HubId == hubId &&
                            b.HobbyBooking != null)
                .AsQueryable();

            // 3. Apply optional filters

            if (filter.BookingId.HasValue)
            {
                query = query.Where(b =>
                    b.BookingId == filter.BookingId.Value);
            }

            if (filter.ClientId.HasValue)
            {
                query = query.Where(b =>
                    b.ClientId == filter.ClientId.Value);
            }

            if (!string.IsNullOrWhiteSpace(filter.ClientName))
            {
                var clientName = filter.ClientName.Trim();

                query = query.Where(b =>
                    (b.Client.ClientNavigation.Fname + " " +
                     b.Client.ClientNavigation.Lname)
                    .Contains(clientName));
            }

            if (!string.IsNullOrWhiteSpace(filter.RoomName))
            {
                var roomName = filter.RoomName.Trim();

                query = query.Where(b =>
                    b.Listing.RoomName == roomName);
            }

            if (filter.Date.HasValue)
            {
                var date = DateOnly.FromDateTime(filter.Date.Value);

                query = query.Where(b => b.Date == date);
            }

            // 4. Project results into DTOs
            var reservations = await query
                .Select(b => new HubReservationDTO
                {
                    BookingId = b.BookingId,

                    ClientId = b.ClientId,

                    ClientName =
                        b.Client.ClientNavigation.Fname + " " +
                        b.Client.ClientNavigation.Lname,

                    ListingId = b.ListingId,

                    RoomName = b.Listing.RoomName ?? string.Empty,

                    Date = b.Date.ToDateTime(TimeOnly.MinValue),

                    StartTime = b.StartTime,

                    EndTime = b.EndTime,

                    TotalPrice = b.TotalPrice,

                    BookedEquipments = b.HobbyBooking!.BookingIncludes
                        .Select(bi => new EquipmentBookingDTO
                        {
                            AvailableEquipmentId = bi.AvailableEquipmentId,
                            Quantity = bi.BookedQuantity,
                            PricePerHour = bi.AvailableEquipment.PricePerHour
                        })
                        .ToList()
                })
                .ToListAsync();

            return reservations;
        }

        public async Task<HubReservationDetailsDTO> GetReservationDetailsAsync(
    int bookingId,
    Guid userId)
        {
            // 1. Retrieve reservation and verify ownership
            var reservation = await _context.Bookings
                .Where(b =>
                    b.BookingId == bookingId &&
                    b.Listing.Hub.HubAdminId == userId &&
                    b.HobbyBooking != null)
                .Select(b => new HubReservationDetailsDTO
                {
                    BookingId = b.BookingId,

                    RoomName = b.Listing.RoomName ?? string.Empty,

                    ClientName =
                        b.Client.ClientNavigation.Fname + " " +
                        b.Client.ClientNavigation.Lname,

                    Date = b.Date.ToDateTime(TimeOnly.MinValue),

                    StartTime = b.StartTime,

                    EndTime = b.EndTime,

                    TotalPrice = b.TotalPrice,

                    BookedEquipments = b.HobbyBooking!.BookingIncludes
                        .Select(bi => new EquipmentBookingDTO
                        {
                            AvailableEquipmentId = bi.AvailableEquipmentId,
                            Quantity = bi.BookedQuantity,
                            PricePerHour = bi.AvailableEquipment.PricePerHour
                        })
                        .ToList()
                })
                .FirstOrDefaultAsync();

            if (reservation == null)
                throw new Exception(
                    "Reservation not found or you do not have permission to access it.");

            return reservation;
        }

        public async Task CancelReservationAsync(
    int bookingId,
    Guid userId)
        {
            // 1. Find reservation and verify ownership
            var booking = await _context.Bookings
                .FirstOrDefaultAsync(b =>
                    b.BookingId == bookingId &&
                    b.Listing.Hub.HubAdminId == userId &&
                    b.HobbyBooking != null);

            if (booking == null)
                throw new Exception(
                    "Reservation not found or you do not have permission.");

            // 2. Check reservation status
            if (booking.status != "Confirmed")
                throw new Exception(
                    "Only confirmed reservations can be cancelled.");

            // 3. Calculate reservation start date and time
            var bookingDateTime = booking.Date.ToDateTime(
                booking.StartTime);

            // 4. Check the 72-hour cancellation rule
            var remainingTime = bookingDateTime - DateTime.Now;

            if (remainingTime < TimeSpan.FromHours(72))
                throw new Exception(
                    "Reservations can only be cancelled at least 72 hours before their start time.");

            // 5. Cancel reservation
            booking.status = "Cancelled";

            await _context.SaveChangesAsync();
        }
        public async Task<HobbyHubOverviewDTO> GetHobbyHubOverviewAsync(
            int hubId,
            Guid userId)
        {
            var today = DateOnly.FromDateTime(DateTime.Today);

            // =========================
            // 1. Verify Hub Ownership
            // =========================

            var hubExists = await _context.Hubs.AnyAsync(h =>
                h.HubId == hubId &&
                h.HubAdminId == userId);

            if (!hubExists)
                throw new Exception("Hub not found or you don't have access to it.");

            // =========================
            // 2. Calculate Current Week
            // =========================

            int daysFromMonday = ((int)today.DayOfWeek + 6) % 7;

            var weekStart = today.AddDays(-daysFromMonday);
            var weekEnd = weekStart.AddDays(6);

            // =========================
            // 3. Get Weekly Bookings
            // =========================

            var weeklyBookings = await _context.Bookings
                .Where(b =>
                    b.Listing.HubId == hubId &&
                    b.status == "Confirmed" &&
                    b.HobbyBooking != null &&
                    b.Date >= weekStart &&
                    b.Date <= weekEnd)
                .Select(b => new
                {
                    b.Date,
                    b.TotalPrice
                })
                .ToListAsync();

            var dailyGroups = weeklyBookings
                .GroupBy(b => b.Date)
                .ToDictionary(g => g.Key, g => new
                {
                    BookingsCount = g.Count(),
                    Revenue = g.Sum(b => b.TotalPrice)
                });

            var weeklyBookingsDTO = Enumerable.Range(0, 7)
                .Select(i =>
                {
                    var date = weekStart.AddDays(i);

                    return new WeeklyHubBookingsDTO
                    {
                        Date = date,
                        BookingsCount = dailyGroups.ContainsKey(date)
                            ? dailyGroups[date].BookingsCount
                            : 0
                    };
                })
                .ToList();

            var weeklyRevenueDTO = Enumerable.Range(0, 7)
                .Select(i =>
                {
                    var date = weekStart.AddDays(i);

                    return new WeeklyHubRevenueDTO
                    {
                        Date = date,
                        Revenue = dailyGroups.ContainsKey(date)
                            ? dailyGroups[date].Revenue
                            : 0
                    };
                })
                .ToList();

            // =========================
            // 4. Today's Statistics
            // =========================

            var todayBookings = weeklyBookings
                .Where(b => b.Date == today)
                .ToList();

            int todaysBookingsCount = todayBookings.Count;

            decimal todaysRevenue = todayBookings.Sum(b => b.TotalPrice);

            // =========================
            // 5. Upcoming Bookings Count
            // =========================

            int upcomingBookingsCount = await _context.Bookings
                .CountAsync(b =>
                    b.Listing.HubId == hubId &&
                    b.status == "Confirmed" &&
                    b.HobbyBooking != null &&
                    b.Date > today);

            // =========================
            // 6. Calendar Strip
            // =========================

            var calendarBookings = await _context.Bookings
                .Where(b =>
                    b.Listing.HubId == hubId &&
                    b.status == "Confirmed" &&
                    b.HobbyBooking != null &&
                    b.Date >= today)
                .OrderBy(b => b.Date)
                .ThenBy(b => b.StartTime)
                .Take(10)
                .Select(b => new OverviewBookingDTO
                {
                    BookingId = b.BookingId,
                    RoomName = b.Listing.RoomName ?? string.Empty,
                    ClientName = b.Client.ClientNavigation.Fname + " " +
                                 b.Client.ClientNavigation.Lname,
                    Date = b.Date,
                    StartTime = b.StartTime,
                    EndTime = b.EndTime
                })
                .ToListAsync();

            // =========================
            // 7. Equipment in Use
            // =========================

            var bookedEquipment = await _context.BookingIncludes
                .Where(bi =>
                    bi.Booking.Booking.Listing.HubId == hubId &&
                    bi.Booking.Booking.status == "Confirmed" &&
                    bi.Booking.Booking.Date == today)
                .GroupBy(bi => bi.AvailableEquipmentId)
                .Select(g => new
                {
                    AvailableEquipmentId = g.Key,
                    BookedQuantity = g.Sum(bi => bi.BookedQuantity)
                })
                .ToListAsync();

            var bookedEquipmentDictionary = bookedEquipment
                .ToDictionary(
                    e => e.AvailableEquipmentId,
                    e => e.BookedQuantity);

            int equipmentInUse = bookedEquipment.Sum(e => e.BookedQuantity);

            // =========================
            // 8. Low Equipment Alerts
            // =========================

            var availableEquipments = await _context.AvailableEquipments
                .Where(ae => ae.HubId == hubId)
                .Select(ae => new
                {
                    ae.AvailableEquipmentId,
                    EquipmentName = ae.Equipment.Name,
                    ae.Quantity
                })
                .ToListAsync();

            var lowEquipments = availableEquipments
                .Select(ae =>
                {
                    int bookedQuantity = bookedEquipmentDictionary
                        .GetValueOrDefault(ae.AvailableEquipmentId, 0);

                    return new LowEquipmentDTO
                    {
                        AvailableEquipmentId = ae.AvailableEquipmentId,
                        EquipmentName = ae.EquipmentName,
                        RemainingQuantity = Math.Max(
                            0,
                            ae.Quantity - bookedQuantity)
                    };
                })
                .Where(e => e.RemainingQuantity <= LowEquipmentThreshold)
                .OrderBy(e => e.RemainingQuantity)
                .ToList();

            // =========================
            // 9. Return Overview
            // =========================

            return new HobbyHubOverviewDTO
            {
                TodaysBookings = todaysBookingsCount,
                UpcomingBookings = upcomingBookingsCount,
                TodaysRevenue = todaysRevenue,
                EquipmentInUse = equipmentInUse,

                WeeklyBookings = weeklyBookingsDTO,
                WeeklyRevenue = weeklyRevenueDTO,

                UpcomingCalendarBookings = calendarBookings,

                LowEquipments = lowEquipments
            };
        }
    }
}
