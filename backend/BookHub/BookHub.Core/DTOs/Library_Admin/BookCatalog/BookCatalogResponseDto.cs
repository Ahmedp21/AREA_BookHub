using BookHub.Core.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.BookCatalog
{
    public class BookCatalogResponseDto
    {
        public int BookId { get; set; }
        public string Title { get; set; } = null!;
        public string Author { get; set; } = null!;
        public string Format { get; set; } = null!; // Digital , Physical  , Both
        public string? DigitalUrl { get; set; }
        public List<BookCategory> Categories { get; set; } = new();
        public string ListingStatus { get; set; } = null!; // Active, Out of Stock, Unlisted
    }
}
