using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HubAdministratorDetailsDTO
    {
        public string Name { get; set; } = string.Empty;

        public string? Phone { get; set; }

        public string? Address { get; set; }

        public string? City { get; set; }

        public string? Email { get; set; }

        public string? Username { get; set; }

        public DateTime RegistrationDate { get; set; }

        public string AccountStatus { get; set; } = string.Empty;
    }
}
