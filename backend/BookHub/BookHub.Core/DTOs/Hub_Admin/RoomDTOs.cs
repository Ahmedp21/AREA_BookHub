using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HubRoomDTO
    {
        public string RoomName { get; set; } = string.Empty;
        public int Capacity { get; set; }
        public decimal PricePerHour { get; set; }
    }

    public class AddRoomDTO
    {
        public string RoomName { get; set; } = string.Empty;
        public int Capacity { get; set; }
        public decimal PricePerHour { get; set; }
    }

    public class UpdateRoomDTO // add name
    {
        public int Capacity { get; set; }
        public decimal PricePerHour { get; set; }
    }
}
