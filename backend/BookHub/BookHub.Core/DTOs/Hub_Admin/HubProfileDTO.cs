using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HubProfileDTO // location
    {
        public int HubId { get; set; }
        public string HubName { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string OpeningHours { get; set; } = string.Empty;
        public List<string> Locations { get; set; } = new();
    }
}
