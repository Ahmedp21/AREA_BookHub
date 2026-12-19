using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.ReadingSpaces;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class ReadingSpaceService : IReadingSpaceService
    {
        private readonly IReadingSpaceRepository _readingSpaceRepository;

        public ReadingSpaceService(IReadingSpaceRepository readingSpaceRepository)
        {
            _readingSpaceRepository = readingSpaceRepository;
        }

        public async Task<List<ReadingSpaceResponseDto>> GetAllReadingSpacesAsync()
        {
            var spaces = await _readingSpaceRepository.GetAllReadingSpacesAsync();

            return spaces.Select(MapToDto).ToList();
        }

        public async Task<List<BookedSlotDto>> GetBookedSlotsAsync(int listingId, DateOnly date)
        {
            var listing = await _readingSpaceRepository.GetListingWithHubAsync(listingId);
            if (listing == null || listing.Hub.ReadingSpaceHub == null)
                throw new KeyNotFoundException("Selected reading space option was not found.");

            var capacity = listing.Hub.ReadingSpaceHub.Capacity;
            var bookedSlots = new List<BookedSlotDto>();

            if (capacity <= 0)
            {
                bookedSlots.Add(new BookedSlotDto
                {
                    StartTime = new TimeOnly(0, 0),
                    EndTime = new TimeOnly(23, 59)
                });
                return bookedSlots;
            }

            var existingBookings = await _readingSpaceRepository.GetBookingsByListingAndDateAsync(listingId, date);
            var activeBookings = existingBookings
                .Where(b => b.status != "Cancelled")
                .ToList();

            for (int hour = 8; hour < 23; hour++)
            {
                var slotStart = new TimeOnly(hour, 0);
                var slotEnd = hour == 23 ? new TimeOnly(23, 59, 59) : new TimeOnly(hour + 1, 0);

                var usedPlaces = activeBookings
                    .Where(b => b.StartTime < slotEnd && b.EndTime > slotStart)
                    .Sum(b => b.BookedPlaces);

                if (capacity - usedPlaces <= 0)
                {
                    bookedSlots.Add(new BookedSlotDto
                    {
                        StartTime = slotStart,
                        EndTime = slotEnd
                    });
                }
            }

            return bookedSlots;
        }

        public async Task<BookingConfirmationDto> CreateBookingAsync(Guid  clientId, CreateReadingSpaceBookingDto dto)
        {

            if (dto.DurationHours <= 0)
                throw new ArgumentException("Duration must be at least 1 hour.");

            if (dto.ReadersCount <= 0)
                throw new ArgumentException("Number of readers must be at least 1.");

            var listing = await _readingSpaceRepository.GetListingWithHubAsync(dto.ListingId);
            if (listing == null || listing.Hub.ReadingSpaceHub == null)
                throw new KeyNotFoundException("Selected reading space option was not found.");

            var capacity = listing.Hub.ReadingSpaceHub.Capacity;

            if (capacity <= 0)
                throw new InvalidOperationException("No places are currently available in this reading space.");


            var endTime = dto.StartTime.AddHours(dto.DurationHours);

            var existingBookings = await _readingSpaceRepository.GetBookingsByListingAndDateAsync(dto.ListingId, dto.Date);
            var activeBookings = existingBookings
                .Where(b => b.status != "Cancelled")
                .ToList();

            for (int i = 0; i < dto.DurationHours; i++)
            {
                var slotStart = dto.StartTime.AddHours(i);
                var slotEnd = slotStart.AddHours(1);

                var usedPlaces = activeBookings
                    .Where(b => b.StartTime < slotEnd && b.EndTime > slotStart)
                    .Sum(b => b.BookedPlaces);

                var remaining = capacity - usedPlaces;

                if (dto.ReadersCount > remaining)
                {
                    throw new InvalidOperationException(
                        $"Only {Math.Max(0, remaining)} place(s) available between {slotStart:HH:mm} and {slotEnd:HH:mm}.");
                }
            }

            var pricePerHour = listing.Hub.ReadingSpaceHub.PricePerHour;
            var totalPrice = pricePerHour * dto.DurationHours * dto.ReadersCount;

            var booking = new Booking
            {
                ClientId = clientId,
                ListingId = dto.ListingId,
                Date = dto.Date,
                StartTime = dto.StartTime,
                EndTime = endTime,
                TotalPrice = totalPrice,
                BookedPlaces = dto.ReadersCount,   
                status = "Confirmed",            
                NormalBooking = new NormalBooking()
            };

            var created = await _readingSpaceRepository.CreateBookingAsync(booking);

            return new BookingConfirmationDto
            {
                BookingId = created.BookingId,
                HubName = listing.Hub.HubName,
                SeatingType = listing.Type,
                Date = created.Date,
                StartTime = created.StartTime,
                EndTime = created.EndTime,
                TotalPrice = created.TotalPrice
            };
        }

        private ReadingSpaceResponseDto MapToDto(ReadingSpaceHub space)
        {
            return new ReadingSpaceResponseDto
            {
                HubId = space.HubId,
                HubName = space.Hub.HubName,
                Phone = space.Hub.Phone,
                OpeningHours = space.Hub.OpeningHours,
                PricePerHour = space.PricePerHour,
                Capacity = space.Capacity,
                Locations = space.Hub.HubLocations.Select(hl => hl.Location).ToList(),
                SeatingOptions = space.Hub.BookingListeds
                            .Select(bl => new SeatingOptionDto
                            {
                                ListingId = bl.ListingId,
                                Type = bl.Type,
                                AvailablePlaces = bl.AvailablePlaces
                            })
                            .ToList(),
                AvailableDates = space.Hub.BookingListeds
                            .Where(bl => bl.IsClosed != true)
                            .Select(bl => bl.Date)
                            .Distinct()
                            .OrderBy(d => d)
                            .ToList()
            };
        }
    }
}
