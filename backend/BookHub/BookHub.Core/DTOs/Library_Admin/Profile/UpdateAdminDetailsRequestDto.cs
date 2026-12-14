using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Profile
{
    public class UpdateAdminDetailsRequestDto
    {
        [Required(ErrorMessage = "Name is required.")]
        public string FullName { get; set; } = null!;

        [Required(ErrorMessage ="Phone is required")]
        public string Phone { get; set; } = null!;
        public string? Address { get; set; }
        public string? City { get; set; }
    }
}
