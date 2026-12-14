using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class AttachedHubDTO
    {
        public int HubId { get; set; }
        public string HubName { get; set; } = string.Empty;
    }
}
