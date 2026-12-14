using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientBookingDTO
    {
        public int BookingId { get; set; }
        public string HubName { get; set; } = null!;
        public string? RoomName { get; set; }
        public string Status { get; set; } = null!;
        public decimal TotalPrice { get; set; }
        public DateOnly Date { get; set; }
        public TimeOnly StartTime { get; set; }
        public TimeOnly EndTime { get; set; }
        public int BookedPlaces { get; set; }
        public bool CanCancel { get; set; }
    }
}
