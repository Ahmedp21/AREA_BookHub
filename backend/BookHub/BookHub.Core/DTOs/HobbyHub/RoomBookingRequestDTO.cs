using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;

namespace BookHub.Core.DTOs.HobbyHub
{
    public class RoomBookingRequestDTO
    {
        public int HubId { get; set; }
        public int ListingId { get; set; }
        public DateTime Date { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public int BookedPlaces { get; set; }
        public List<EquipmentBookingDTO> Equipments { get; set; } = new();
    }
}
