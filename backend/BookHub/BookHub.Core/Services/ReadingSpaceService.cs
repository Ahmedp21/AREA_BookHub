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
            var bookings = await _readingSpaceRepository.GetBookingsByListingAndDateAsync(listingId, date);
            return bookings.Select(b => new BookedSlotDto
            {
                StartTime = b.StartTime,
                EndTime = b.EndTime
            }).ToList();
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

            if (dto.ReadersCount > listing.AvailablePlaces)
                throw new InvalidOperationException($"Maximum allowed readers for {listing.Type} is {listing.AvailablePlaces}.");

            var endTime = dto.StartTime.AddHours(dto.DurationHours);

            var existingBookings = await _readingSpaceRepository.GetBookingsByListingAndDateAsync(dto.ListingId, dto.Date);
            var hasConflict = existingBookings.Any(b =>
                dto.StartTime < b.EndTime &&
                endTime > b.StartTime);

            if (hasConflict)
                throw new InvalidOperationException("This time slot is already booked.");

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
                            .ToList()
            };
        }
    }
}
