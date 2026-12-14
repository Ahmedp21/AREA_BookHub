using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HubProfileDTO
    {
        public int HubId { get; set; }

        public string HubName { get; set; } = null!;

        public string? Phone { get; set; }

        public string? OpeningHours { get; set; }

        public List<string> Locations { get; set; } = new();

        public HubAdministratorDetailsDTO AdministratorDetails { get; set; } = null!;
    }
}
