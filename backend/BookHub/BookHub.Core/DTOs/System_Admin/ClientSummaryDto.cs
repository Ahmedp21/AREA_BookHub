using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.System_Admin
{
    public class ClientSummaryDto
    {
        public Guid ClientId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = "Client";

        // "Active" or "Suspended"
        public string Status { get; set; } = "Active";
        public bool IsActive { get; set; }

        public int OrdersCount { get; set; }
        public int BookingsCount { get; set; }
        public DateTime JoinDate { get; set; }
    }
}
