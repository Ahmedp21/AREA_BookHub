using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Reading_Space_Admin
{

    public class ReadingSpaceAdminProfileResponseDto
    {
        // Hub Profile
        public int HubId { get; set; }
        public string HubName { get; set; } = string.Empty;
        public string? HubPhone { get; set; }
        public string? OpeningHours { get; set; }
        public List<string> Locations { get; set; } = new();

        // Administrator Details
        public string AdminName { get; set; } = string.Empty;
        public string? AdminPhone { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public DateTime RegistrationDate { get; set; }
        public string AccountStatus { get; set; } = "Active";
    }


    public class UpdateReadingSpaceDetailsRequestDto
    {
        [Required(ErrorMessage = "Hub Name is required.")]
        public string HubName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Phone is required.")]
        public string Phone { get; set; } = string.Empty;

        public string? OpeningHours { get; set; }


        [Required(ErrorMessage = "At least one location is required.")]
        [MinLength(1, ErrorMessage = "At least one location is required.")]
        public List<string> Locations { get; set; } = new();
    }

    public class UpdateReaedingSpaceAdminDetailsRequestDto
    {
        [Required(ErrorMessage = "Name is required.")]
        public string Name { get; set; } = string.Empty;

        public string? Phone { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
    }

    // reading space settings (reading space admin)
    public class ReadingSpaceSettingsResponseDto
    {
        public int HubId { get; set; }
        public decimal PricePerHour { get; set; }
        public int Capacity { get; set; }
    }
    public class UpdateReadingSpaceSettingsRequestDto
    {
        [Required(ErrorMessage = "Price per hour is required.")]
        [Range(0.01, double.MaxValue, ErrorMessage = "Price per hour must be greater than 0.")]
        public decimal PricePerHour { get; set; }

        [Required(ErrorMessage = "Capacity is required.")]
        [Range(1, int.MaxValue, ErrorMessage = "Capacity must be at least 1 reader.")]
        public int Capacity { get; set; }
    }


    // overview

    public class ReadingSpaceOverviewResponseDto
    {
        // Top Cards
        public int TodaysBookings { get; set; }
        public int UpcomingBookings { get; set; }
        public decimal Revenue { get; set; }

        // Weekly Charts
        public List<DailyBookingsPointDto> WeeklyHubBookings { get; set; } = new();
        public List<DailyRevenuePointDto> WeeklyHubRevenue { get; set; } = new();
    }

    public class DailyBookingsPointDto
    {
        public string Day { get; set; } = string.Empty; // Mon, Tue, ...
        public int BookingsCount { get; set; }
    }

    public class DailyRevenuePointDto
    {
        public string Day { get; set; } = string.Empty; // Mon, Tue, ...
        public decimal Revenue { get; set; }
    }

    // reservations 

    public class ReadingSpaceReservationResponseDto
    {
        public int BookingId { get; set; }
        public Guid ClientId { get; set; }
        public string ClientName { get; set; } = string.Empty;
        public int ListingId { get; set; }
        public string SpaceName { get; set; } = string.Empty; // Room_Name 
        public DateOnly Date { get; set; }
        public TimeOnly StartTime { get; set; }
        public TimeOnly EndTime { get; set; }
        public int BookedPlaces { get; set; }
        public decimal TotalPrice { get; set; }
        public string Status { get; set; } = string.Empty;
        public bool CanCancel { get; set; } 
    }

}
