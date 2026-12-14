using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.BookCatalog
{
    public class CreateBookRequestDto
    {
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

        public List<int> CategoryIds { get; set; } = new(); // for each categor return it's id 


        [Range(0, double.MaxValue)]
        public decimal Price { get; set; }

        [Range(0, int.MaxValue)]
        public int Quantity { get; set; }

        [Required]
        [RegularExpression("^(Active|Out of Stock|Unlisted)$", ErrorMessage = "Status must be Active, Out of Stock, or Unlisted.")]
        public string Status { get; set; } = "Active";

        public bool RentCapability { get; set; }

        [Range(0, double.MaxValue)]
        public decimal RentPricePerWeek { get; set; }
    }
}
