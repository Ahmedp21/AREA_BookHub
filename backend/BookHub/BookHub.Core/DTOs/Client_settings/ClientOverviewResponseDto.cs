using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientOverviewResponseDto
    {
        public string ClientName { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public DateTime RegistrationDate { get; set; }
        public string Status { get; set; } = "Active";
        public int ReservedHobbyRoomsCount { get; set; }
        public int ActiveListingsCount { get; set; }
    }
}
