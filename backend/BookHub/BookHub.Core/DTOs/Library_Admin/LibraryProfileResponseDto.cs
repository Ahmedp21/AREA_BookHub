using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin
{
    public class LibraryProfileResponseDto
    {
        public string LibraryName { get; set; } = null!;
        public string Phone { get; set; } = null!;
        public string OpeningHours { get; set; } = null!;
        public string LibraryLocation { get; set; } = null!;
    }
}
