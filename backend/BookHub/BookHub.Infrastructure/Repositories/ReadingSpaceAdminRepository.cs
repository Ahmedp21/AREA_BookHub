using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.DTOs.Reading_Space_Admin;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class ReadingSpaceAdminRepository : IReadingSpaceAdminRepository
    {
        private readonly BookHubDbContext _context;

        public ReadingSpaceAdminRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<ReadingSpaceAdminProfileResponseDto> GetProfileAsync(Guid readingSpaceAdminId)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == readingSpaceAdminId)
                ?? throw new KeyNotFoundException("Administrator account not found.");

            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .Include(h => h.HubLocations)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            return MapToResponse(hub, user);
        }

        public async Task<ReadingSpaceAdminProfileResponseDto> UpdateReadingSpaceDetailsAsync(
            Guid readingSpaceAdminId,
            UpdateReadingSpaceDetailsRequestDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == readingSpaceAdminId)
                ?? throw new KeyNotFoundException("Administrator account not found.");

            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .Include(h => h.HubLocations)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            hub.HubName = dto.HubName.Trim();
            hub.Phone = dto.Phone.Trim();
            hub.OpeningHours = string.IsNullOrWhiteSpace(dto.OpeningHours) ? null : dto.OpeningHours.Trim();

            var cleanedLocations = dto.Locations
                .Where(l => !string.IsNullOrWhiteSpace(l))
                .Select(l => l.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (cleanedLocations.Count == 0)
                throw new ArgumentException("At least one location is required.");

            _context.HubLocations.RemoveRange(hub.HubLocations);

            foreach (var loc in cleanedLocations)
            {
                hub.HubLocations.Add(new HubLocation
                {
                    HubId = hub.HubId,
                    Location = loc
                });
            }

            await _context.SaveChangesAsync();

            return MapToResponse(hub, user);
        }

        public async Task<ReadingSpaceAdminProfileResponseDto> UpdateAdminDetailsAsync(
            Guid readingSpaceAdminId,
            UpdateAdminDetailsRequestDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == readingSpaceAdminId)
                ?? throw new KeyNotFoundException("Administrator account not found.");

            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .Include(h => h.HubLocations)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            var nameParts = dto.FullName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
            user.Fname = nameParts[0];
            user.Lname = nameParts.Length > 1 ? nameParts[1] : string.Empty;
            user.PhoneNumber = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim();
            user.Street = string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim();
            user.City = string.IsNullOrWhiteSpace(dto.City) ? null : dto.City.Trim();

            await _context.SaveChangesAsync();

            return MapToResponse(hub, user);
        }

        private static ReadingSpaceAdminProfileResponseDto MapToResponse(Hub hub, User user) => new()
        {
            HubId = hub.HubId,
            HubName = hub.HubName,
            HubPhone = hub.Phone,
            OpeningHours = hub.OpeningHours,
            Locations = hub.HubLocations
                .Select(l => l.Location)
                .ToList(),

            AdminName = $"{user.Fname} {user.Lname}".Trim(),
            AdminPhone = user.PhoneNumber,
            Address = user.Street,
            City = user.City,
            Email = user.Email ?? string.Empty,
            Username = user.UserName ?? string.Empty,
            RegistrationDate = user.RegistrationDate,
            AccountStatus = user.AccountStatus
        };


    /// reading space settings
    /// 
    public async Task<ReadingSpaceSettingsResponseDto> GetSettingsAsync(Guid readingSpaceAdminId)
        {
            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            return new ReadingSpaceSettingsResponseDto
            {
                HubId = hub.HubId,
                PricePerHour = hub.ReadingSpaceHub!.PricePerHour, 
                Capacity = hub.ReadingSpaceHub.Capacity
            };
        }

        public async Task<ReadingSpaceSettingsResponseDto> UpdateSettingsAsync(
            Guid readingSpaceAdminId,
            UpdateReadingSpaceSettingsRequestDto dto)
        {
            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            hub.ReadingSpaceHub!.PricePerHour = dto.PricePerHour;
            hub.ReadingSpaceHub.Capacity = dto.Capacity;

            await _context.SaveChangesAsync();

            return new ReadingSpaceSettingsResponseDto
            {
                HubId = hub.HubId,
                PricePerHour = hub.ReadingSpaceHub.PricePerHour,
                Capacity = hub.ReadingSpaceHub.Capacity
            };
        }

        // overview 

        public async Task<ReadingSpaceOverviewResponseDto> GetOverviewAsync(Guid readingSpaceAdminId)
        {
            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            var today = DateOnly.FromDateTime(DateTime.Today);

            // بداية الأسبوع (الاثنين)
            int diff = (7 + (DateTime.Today.DayOfWeek - DayOfWeek.Monday)) % 7;
            var weekStart = DateOnly.FromDateTime(DateTime.Today.AddDays(-diff));

            var bookings = await _context.Bookings
                .Include(b => b.Listing)
                .Where(b => b.Listing.HubId == hub.HubId)
                .ToListAsync();

            var confirmedBookings = bookings
                .Where(b => string.Equals(b.status, "Confirmed", StringComparison.OrdinalIgnoreCase))
                .ToList();

            var todaysBookings = bookings
                .Count(b => b.Date == today);

            var upcomingBookings = confirmedBookings
                .Count(b => b.Date >= today);

            var totalRevenue = confirmedBookings
                .Sum(b => b.TotalPrice);

            var weekDays = Enumerable.Range(0, 7)
                .Select(offset => weekStart.AddDays(offset))
                .ToList();

            var weeklyBookings = weekDays.Select(date => new DailyBookingsPointDto
            {
                Day = date.ToString("ddd"),
                BookingsCount = bookings.Count(b => b.Date == date)
            }).ToList();

            var weeklyRevenue = weekDays.Select(date => new DailyRevenuePointDto
            {
                Day = date.ToString("ddd"),
                Revenue = confirmedBookings
                    .Where(b => b.Date == date)
                    .Sum(b => b.TotalPrice)
            }).ToList();

            return new ReadingSpaceOverviewResponseDto
            {
                TodaysBookings = todaysBookings,
                UpcomingBookings = upcomingBookings,
                Revenue = totalRevenue,
                WeeklyHubBookings = weeklyBookings,
                WeeklyHubRevenue = weeklyRevenue
            };
        }

        // reservations 
        public async Task<List<ReadingSpaceReservationResponseDto>> GetReservationsAsync(Guid readingSpaceAdminId)
        {
            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            var bookings = await _context.Bookings
                .Include(b => b.Listing)
                .Include(b => b.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .Where(b => b.Listing.HubId == hub.HubId)
                .OrderByDescending(b => b.Date)
                .ThenByDescending(b => b.StartTime)
                .ToListAsync();

            var now = DateTime.Now;

            return bookings.Select(b => MapToReservationDto(b, now)).ToList();
        }

        public async Task<ReadingSpaceReservationResponseDto> CancelReservationAsync(
            Guid readingSpaceAdminId,
            int bookingId)
        {
            var hub = await _context.Hubs
                .Include(h => h.ReadingSpaceHub)
                .FirstOrDefaultAsync(h => h.HubAdminId == readingSpaceAdminId && h.ReadingSpaceHub != null)
                ?? throw new KeyNotFoundException("Reading space hub not found for this administrator.");

            var booking = await _context.Bookings
                .Include(b => b.Listing)
                .Include(b => b.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .FirstOrDefaultAsync(b => b.BookingId == bookingId && b.Listing.HubId == hub.HubId)
                ?? throw new KeyNotFoundException("Reservation not found for this hub.");

            if (string.Equals(booking.status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Reservation is already cancelled.");

            var now = DateTime.Now;
            var startDateTime = booking.Date.ToDateTime(booking.StartTime);

            if ((startDateTime - now).TotalHours < 72)
                throw new InvalidOperationException("Reservations can only be cancelled at least 72 hours before the start time.");

            booking.status = "Cancelled";

            await _context.SaveChangesAsync();

            return MapToReservationDto(booking, now);
        }

        private static ReadingSpaceReservationResponseDto MapToReservationDto(Booking b, DateTime now)
        {
            var startDateTime = b.Date.ToDateTime(b.StartTime);
            var isConfirmed = string.Equals(b.status, "Confirmed", StringComparison.OrdinalIgnoreCase);

            return new ReadingSpaceReservationResponseDto
            {
                BookingId = b.BookingId,
                ClientId = b.ClientId,
                ClientName = b.Client?.ClientNavigation != null
                    ? $"{b.Client.ClientNavigation.Fname} {b.Client.ClientNavigation.Lname}".Trim()
                    : string.Empty,
                ListingId = b.ListingId,
                SpaceName = !string.IsNullOrWhiteSpace(b.Listing.RoomName)
                    ? b.Listing.RoomName
                    : b.Listing.Type,
                Date = b.Date,
                StartTime = b.StartTime,
                EndTime = b.EndTime,
                BookedPlaces = b.BookedPlaces,
                TotalPrice = b.TotalPrice,
                Status = b.status,
                CanCancel = isConfirmed && (startDateTime - now).TotalHours >= 72
            };
        }

    }
}