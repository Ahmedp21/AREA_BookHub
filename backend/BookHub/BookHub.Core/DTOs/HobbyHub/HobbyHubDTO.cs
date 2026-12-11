using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.HobbyHub
{
    public class HobbyHubDTO
    {
        public int HubId { get; set; }
        public string HubName { get; set; }
        public List<string>? Locations { get; set; } = new();
        public string Phone { get; set; }
        public string? OpeningHours { get; set; }

        public int AvailableRoomsCount { get; set; }
        public int AvailableEquipmentCount { get; set; }

        public List<string> HobbyCategories { get; set; } = new();
    }
}
