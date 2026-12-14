using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientReceiptItemDto
    {
        public int OrderItemId { get; set; }
        public int ListedBookId { get; set; }
        public string BookTitle { get; set; } = string.Empty;
        public string Author { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public string? SoftCopyUrl { get; set; }
    }
}
