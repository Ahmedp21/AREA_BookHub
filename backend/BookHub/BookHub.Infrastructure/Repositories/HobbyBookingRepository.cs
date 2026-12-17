using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Infrastructure.Persistence;
using System.Security.Claims;
using BookHub.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http;

namespace BookHub.Infrastructure.Repositories
{
    public class HobbyBookingRepository :IHobbyBookingRepository
    {
        private readonly BookHubDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        private DayOfWeek? DayFromAbbreviation(string day)
        {
            switch (day)
            {
                case "Sat": return DayOfWeek.Saturday;
                case "Sun": return DayOfWeek.Sunday;
                case "Mon": return DayOfWeek.Monday;
                case "Tue": return DayOfWeek.Tuesday;
                case "Wed": return DayOfWeek.Wednesday;
                case "Thu": return DayOfWeek.Thursday;
                case "Fri": return DayOfWeek.Friday;
                default: return null;
            }
        }
        private bool IsHubOpenAtThatDay(DayOfWeek day, string opening)
        {
            if (opening == null)
                return false;

            string[] splitted = opening.Split(' ');

            if (splitted[0] == "Daily")
                return true;

            string[] days = splitted[0].Split('-');

            if (days.Length != 2)
                return false;

            var startDay = DayFromAbbreviation(days[0]);
            var endDay = DayFromAbbreviation(days[1]);

            if (startDay == null || endDay == null)
                return false;

            int selected = (int)day;
            int start = (int)startDay.Value;
            int end = (int)endDay.Value;

            if (start <= end)
                return selected >= start && selected <= end;

            return selected >= start || selected <= end;
        }
        public HobbyBookingRepository(BookHubDbContext context,
             IHttpContextAccessor httpContextAccessor
            )
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<int> ReserveRoomAsync(RoomBookingRequestDTO request)
        {
            // Get the logged-in client's ID
            var userId = _httpContextAccessor.HttpContext?
                .User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userId, out Guid clientId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            // Validate date and time
            if (request.Date.Date < DateTime.Today)
                throw new ArgumentException("Invalid booking date.");

            if (request.EndTime <= request.StartTime)
                throw new ArgumentException("End time must be after start time.");

            

            //  Find the listing
            var listing = await _context.BookingListeds
                .FirstOrDefaultAsync(l => l.ListingId == request.ListingId);

            if (listing == null || listing.Type != "Room")
                throw new KeyNotFoundException("Room listing not found.");

            if (listing.IsClosed)
                throw new Exception("This listing is closed.");

            // Find the exact room using HubId + RoomName
            var room = await _context.Rooms
                .FirstOrDefaultAsync(r =>
                    r.HubId == listing.HubId &&
                    r.Name == listing.RoomName);

            if (room == null)
                throw new KeyNotFoundException("Room not found.");


            if (request.BookedPlaces <= 0)
                throw new ArgumentException("You must book at least one place.");

            // Check room availability
            var date = DateOnly.FromDateTime(request.Date);
            var startTime = TimeOnly.FromTimeSpan(request.StartTime);
            var endTime = TimeOnly.FromTimeSpan(request.EndTime);

            var alreadyBookedPlaces = await _context.Bookings
            .Where(b =>
                b.status == "Confirmed" &&
                b.ListingId == request.ListingId &&
                b.Date == date &&
                b.StartTime < endTime &&
                b.EndTime > startTime)
            .SumAsync(b => (int?)b.BookedPlaces) ?? 0;

            if (alreadyBookedPlaces + request.BookedPlaces > room.Capacity)
                throw new InvalidOperationException("Not enough available places.");
            if (request.BookedPlaces > room.Capacity)
                throw new ArgumentException("Requested places exceed room capacity.");


            // Validate requested equipment
            var equipmentIds = request.Equipments
                .Select(e => e.AvailableEquipmentId)
                .ToList();

            if (equipmentIds.Distinct().Count() != equipmentIds.Count)
                throw new ArgumentException("Duplicate equipment entries are not allowed.");

            if (request.Equipments.Any(e => e.Quantity <= 0))
                throw new ArgumentException("Equipment quantity must be greater than or equal zero.");

            var availableEquipments = await _context.AvailableEquipments
                .Where(e =>
                    equipmentIds.Contains(e.AvailableEquipmentId) &&
                    e.HubId == listing.HubId)
                .ToListAsync();

            if (availableEquipments.Count != equipmentIds.Count)
                throw new KeyNotFoundException("Some requested equipment does not exist in this hub.");

            // Calculate the duration
            decimal durationHours =
                (decimal)(request.EndTime - request.StartTime).TotalHours;

            // Calculate room price
            decimal totalPrice = room.PricePerHour * durationHours * request.BookedPlaces;

            // Check equipment availability and calculate equipment prices
            foreach (var requestedEquipment in request.Equipments)
            {
                var equipment = availableEquipments
                    .First(e => e.AvailableEquipmentId ==
                                requestedEquipment.AvailableEquipmentId);

                var alreadyBooked = await _context.BookingIncludes
                    .Where(bi =>
                        bi.AvailableEquipmentId == equipment.AvailableEquipmentId &&
                        bi.Booking.Booking.Date == date &&
                        bi.Booking.Booking.StartTime < endTime &&
                        bi.Booking.Booking.EndTime > startTime &&
                        bi.Booking.Booking.Listing.HubId == listing.HubId)
                    .SumAsync(bi => (int?)bi.BookedQuantity) ?? 0;

                if (alreadyBooked + requestedEquipment.Quantity > equipment.Quantity)
                    throw new InvalidOperationException(
                        $"Not enough available quantity for equipment ID {equipment.AvailableEquipmentId}.");

                totalPrice += equipment.PricePerHour *
                              requestedEquipment.Quantity *
                              durationHours;
            }

            // Start transaction
            await using var transaction =
                await _context.Database.BeginTransactionAsync();

            try
            {
                // Create the main booking
                var booking = new Booking
                {
                    ClientId = clientId,
                    ListingId = request.ListingId,
                    Date = date,
                    StartTime = startTime,
                    EndTime = endTime,
                    TotalPrice = totalPrice,
                    BookedPlaces = request.BookedPlaces
                };

                _context.Bookings.Add(booking);

                await _context.SaveChangesAsync();


                // Create HobbyBooking
                var hobbyBooking = new HobbyBooking
                {
                    BookingId = booking.BookingId
                };

                _context.HobbyBookings.Add(hobbyBooking);

                await _context.SaveChangesAsync();

                // Create equipment booking records
                var bookingIncludes = request.Equipments.Select(e =>
                    new BookingInclude
                    {
                        BookingId = booking.BookingId,
                        AvailableEquipmentId = e.AvailableEquipmentId,
                        BookedQuantity = e.Quantity
                    });

                _context.BookingIncludes.AddRange(bookingIncludes);

                await _context.SaveChangesAsync();

                // Commit transaction
                await transaction.CommitAsync();

                return booking.BookingId;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        
        public async Task<List<EquipmentBookingDTO>> GetAvailableEqipmentsAsync(int hub_id)
        {
            var query = await _context.AvailableEquipments
                .Where(ae => ae.HubId == hub_id)
                .Select(ae => new EquipmentBookingDTO
                {
                    AvailableEquipmentId = ae.AvailableEquipmentId,
                    EquipmentName = ae.Equipment.Name,
                    Quantity = ae.Quantity,
                    PricePerHour = ae.PricePerHour
                })
                .ToListAsync();

            return query;
        }

        public async Task<AvailableRoomSlotsResponseDTO> GetAvailableRoomSlotsAsync(AvailableRoomSlotsRequestDTO request)
        {
            DayOfWeek day = request.Date.DayOfWeek;
            var opening_hours = await _context.Database
            .SqlQuery<string>($@"
                select opening_hours as Value
                from booking_listed bl
                join hub hh on bl.hub_id = hh.hub_id
                where bl.listing_id = {request.ListingId}
            ")
            .FirstOrDefaultAsync();

            if (opening_hours == null)
            {
                throw new Exception("Listing not found.");
            }

            bool open = IsHubOpenAtThatDay(day, opening_hours);

            if(open)
            {
                string[] parts = opening_hours.Split(' ');

                TimeOnly start = TimeOnly.Parse(parts[1] + " " + parts[2]);
                TimeOnly end = TimeOnly.Parse(parts[4] + " " + parts[5]);

                DateOnly date = request.Date;

                var capacity = await _context.Database
                .SqlQuery<int>($@"
                    select r.capacity as Value
                    from room r
                    join booking_listed bl
                        on r.name = bl.Room_Name
                        and r.hub_id = bl.hub_id
                    where bl.listing_id = {request.ListingId}
                ")
                .FirstOrDefaultAsync();

                if (capacity == 0)
                {
                    throw new Exception("Room not found for this listing.");
                }

                List<AvailableRoomSlotDTO> availableSlots = new List<AvailableRoomSlotDTO>();

                for (TimeOnly current = start; current.AddHours(1) <= end;
                 current = current.AddHours(1))
                {
                    TimeOnly slotStart = current;
                    TimeOnly slotEnd = current.AddHours(1);

                    var alreadyBookedPlaces = await _context.Bookings
                     .Where(b =>
                         b.ListingId == request.ListingId &&
                         b.Date == date &&
                         b.status == "Confirmed" &&
                         b.StartTime < slotEnd &&
                         b.EndTime > slotStart)
                     .SumAsync(b => (int?)b.BookedPlaces) ?? 0;

                    int availablePlaces = Math.Max(0, capacity - alreadyBookedPlaces);

                    AvailableRoomSlotDTO slot = new AvailableRoomSlotDTO();
                    slot.StartTime = slotStart;
                    slot.EndTime = slotEnd;
                    slot.AvailablePlaces = availablePlaces;

                    availableSlots.Add(slot);

                }
                AvailableRoomSlotsResponseDTO respone = new AvailableRoomSlotsResponseDTO();
                respone.Slots = availableSlots;
                respone.Date = request.Date;
                respone.ListingId = request.ListingId;

                return respone;
            }
            else
            {
                return new AvailableRoomSlotsResponseDTO
                {
                    ListingId = request.ListingId,
                    Date = request.Date,
                    Slots = new List<AvailableRoomSlotDTO>()
                };
            }


        }
    }
}
