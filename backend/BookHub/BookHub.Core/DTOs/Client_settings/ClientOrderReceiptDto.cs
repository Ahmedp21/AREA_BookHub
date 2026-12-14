using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientOrderReceiptDto
    {
        public int OrderId { get; set; }
        public int ItemCount { get; set; }
        public DateTime? PaymentDate { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public decimal TotalPrice { get; set; }

        // "Paid", "Delivered", "Pending Payment", "Cancelled"
        public string Status { get; set; } = string.Empty;
        public bool CanCancel { get; set; }
        public bool CanOpenSoftCopy { get; set; }

        public List<ClientReceiptItemDto> Items { get; set; } = new();
    }
}
