using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HobbyHubOverviewDTO
    {
        public int TodaysBookings { get; set; }

        public int UpcomingBookings { get; set; }

        public decimal TodaysRevenue { get; set; }

        public int EquipmentInUse { get; set; }

        public List<WeeklyHubBookingsDTO> WeeklyBookings { get; set; } = new();

        public List<WeeklyHubRevenueDTO> WeeklyRevenue { get; set; } = new();

        public List<OverviewBookingDTO> UpcomingCalendarBookings { get; set; } = new();

        public List<LowEquipmentDTO> LowEquipments { get; set; } = new();
    }
}
