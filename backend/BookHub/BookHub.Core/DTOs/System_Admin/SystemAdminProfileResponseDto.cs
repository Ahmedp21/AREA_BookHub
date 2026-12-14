using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.System_Admin
{
    public class SystemAdminProfileResponseDto
    {
        public Guid AdminId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Role { get; set; } = "System Admin";
        public string AccountStatus { get; set; } = "Active";
        public DateTime MemberSince { get; set; }
    }
}
