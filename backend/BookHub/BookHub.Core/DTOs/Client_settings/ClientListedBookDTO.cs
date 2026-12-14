using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientListedBookDTO
    {
        public int ListedBookId { get; set; }

        public string Title { get; set; } = null!;
        public string Author { get; set; } = null!;
        public string? Description { get; set; }

        public string Format { get; set; } = null!;

        public string Status { get; set; } = null!;

        public int Quantity { get; set; }

        public decimal Price { get; set; }

        public bool RentCapability { get; set; }
        public decimal RentPricePerWeek { get; set; }
    }
}
