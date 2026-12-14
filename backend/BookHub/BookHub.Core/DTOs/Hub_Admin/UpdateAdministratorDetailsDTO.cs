using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class UpdateAdministratorDetailsDTO
    {
        public string Fname { get; set; } = null!;

        public string Lname { get; set; } = null!;

        public string? PhoneNumber { get; set; }

        public string? Street { get; set; }

        public string? City { get; set; }

        public string? Email { get; set; }

        public string? UserName { get; set; }
    }
}
