using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.DTOs.HobbyHub;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HubReservationDTO // booked equip
    {
        public int BookingId { get; set; }

        public Guid ClientId { get; set; }
        public string ClientName { get; set; } = string.Empty;

        public int ListingId { get; set; }
        public string RoomName { get; set; } = string.Empty;

        public DateTime Date { get; set; }
        public TimeOnly StartTime { get; set; }
        public TimeOnly EndTime { get; set; }

        public decimal TotalPrice { get; set; }

        public List<EquipmentBookingDTO> BookedEquipments { get; set; } = new();
    }

    public class ReservationFilterDTO
    {
        public int? BookingId { get; set; }
        public Guid? ClientId { get; set; }
        public string? ClientName { get; set; }
        public string? RoomName { get; set; }
        public DateTime? Date { get; set; }
    }

    public class HubReservationDetailsDTO
    {
        public int BookingId { get; set; }

        public string RoomName { get; set; } = string.Empty;

        public string ClientName { get; set; } = string.Empty;

        public DateTime Date { get; set; }

        public TimeOnly StartTime { get; set; }

        public TimeOnly EndTime { get; set; }

        public decimal TotalPrice { get; set; }

        public List<EquipmentBookingDTO> BookedEquipments { get; set; } = new();
    }

    
}
