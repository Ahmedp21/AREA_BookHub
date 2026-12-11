using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.HobbyHub
{
    public class HobbyRoomDTO
    {
        public int HubId { get; set; }
        public string RoomName { get; set; }
        public string HubName { get; set; }
        public int Capacity { get; set; }
        public decimal PricePerHour { get; set; }
        public int ListingId { get; set; }
        public int AvailablePlaces { get; set; }
    }
}
