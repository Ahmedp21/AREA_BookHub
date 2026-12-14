using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.BookCatalog
{
    public class UpdateBookRequestDto
    {
        [Required]
        public int bookId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = null!;

        [Required]
        [MaxLength(150)]
        public string Author { get; set; } = null!;

        [Required]
        [RegularExpression("^(Digital|Physical|Both)$", ErrorMessage = "Format must be Digital, Physical, or Both.")]
        public string Format { get; set; } = null!;

        [MaxLength(500)]
        public string? DigitalUrl { get; set; }

        public List<int> CategoryIds { get; set; } = new();
    }
}
