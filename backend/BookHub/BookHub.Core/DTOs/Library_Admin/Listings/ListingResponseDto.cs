using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Listings
{
    public class ListingResponseDto
    {
        public int ListingId { get; set; }
        public int BookId { get; set; }
        public string BookTitle { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public int Quantity { get; set; }
        public bool RentCapability { get; set; }
        public decimal? RentPricePerWeek { get; set; }
        public string Status { get; set; } = string.Empty; // Active, Out of Stock, Paused, Unlisted
    }
}
