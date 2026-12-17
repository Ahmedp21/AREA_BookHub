using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class EditListedBookDTO
    {
        [Required]
        public string BookTitle { get; set; } = null!;

        [Required]
        public string BookCategory { get; set; } = null!;

        [Required]
        public string AuthorName { get; set; } = null!;

        public string Format { get; set; } = null!;

        public string? Description { get; set; }

        public int SalePrice { get; set; }

        public string Status { get; set; } = null!;

        public bool RentCapability { get; set; }

        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }

        public int RentPricePerWeek { get; set; }

        public string? URL { get; set; }
    }
}
