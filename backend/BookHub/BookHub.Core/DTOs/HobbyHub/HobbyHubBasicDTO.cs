using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.HobbyHub
{
    
    public class HobbyHubBasicDTO
    {
        public int HubId { get; set; }
        public string HubName { get; set; }
        public string Phone { get; set; }
        public string? OpeningHours { get; set; }

        public int AvailableRoomsCount { get; set; }
        public int AvailableEquipmentCount { get; set; }
    }
}
