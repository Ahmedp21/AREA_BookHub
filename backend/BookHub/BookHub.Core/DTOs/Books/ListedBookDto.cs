using BookHub.Core.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Books
{
    public class ListedBookDto
    {
        public int ListedBookId { get; set; }
        public int ProviderId { get; set; }
        public string ProviderName { get; set; } = null!;
        public string ProviderType { get; set; } = null!;
        public string Status { get; set; } = null!;
        public decimal Price { get; set; }
        public int Quantity { get; set; }
        public bool RentCapability { get; set; }
        public decimal RentPricePerWeek { get; set; }

        public string Phone { get; set; } = null!;

        // for library 
        public List<string>? Locations { get; set; }

        // for client
        public string? Street { get; set; }
        public string? City { get; set; }
    }
}
