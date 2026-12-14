using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Listings
{
    public class UpdateListingRequestDto
    {
        [Required]
        public int ListingId { get; set; }

        [Range(0.01, double.MaxValue, ErrorMessage = "Price must be greater than 0.")]
        public decimal Price { get; set; }

        [Range(0, int.MaxValue, ErrorMessage = "Quantity cannot be negative.")]
        public int Quantity { get; set; }

        [Required]
        public string Status { get; set; } = "Active"; 

        public bool RentCapability { get; set; }

        [Range(0, double.MaxValue)]
        public decimal RentPricePerWeek { get; set; }
    }
}
