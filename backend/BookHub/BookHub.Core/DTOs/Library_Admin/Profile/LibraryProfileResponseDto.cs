using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Profile
{
    public class LibraryProfileResponseDto
    {
        // Library Details
        public int LibraryId { get; set; }
        public string LibraryName { get; set; } = string.Empty;
        public string? LibraryPhone { get; set; }
        public List<string>? LibraryLocations { get; set; }
        public string? OpeningHours { get; set; }

        // Administrator Details
        public Guid AdminId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Address { get; set; } // Street
        public string? City { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public DateTime RegistrationDate { get; set; }
        public string AccountStatus { get; set; } = string.Empty;
    }
}
