using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Profile
{
    public class UpdateLibraryDetailsRequestDto
    {
        [Required(ErrorMessage = "Library name is required.")]
        public string LibraryName { get; set; } = null!;

        [Required(ErrorMessage = "Phone is required.")]
        public string Phone { get; set; } = null!;

        [Required(ErrorMessage = "Library location is required.")]
        public List<string> LibraryLocations { get; set; } = null!;

        public string? OpeningHours { get; set; }
    }
}
