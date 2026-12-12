using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Books
{
    public class BookResponseDto
    {
        public int BookId { get; set; }
        public string Title { get; set; } = null!;
        public string Author { get; set; } = null!;
        public string? Url { get; set; }
        public string? Description { get; set; }
        public string DigitalOrPhysical { get; set; } = null!;
        public decimal? CheapestPrice { get; set; }  // the provider's cheapest price for the one book
        public decimal? CheapestRentPricePerWeek { get; set; }
        public bool IsRentable { get; set; }
        public List<string> Categories { get; set; } = new();
        public List<ListedBookDto> Listings { get; set; } = new();
    }
}
