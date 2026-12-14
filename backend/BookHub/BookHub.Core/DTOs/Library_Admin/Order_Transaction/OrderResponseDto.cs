using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Order_Transaction
{
    public class OrderResponseDto
    {
        public int OrderId { get; set; }
        public int? TransactionId { get; set; }

        public Guid ClientId { get; set; }
        public string ClientName { get; set; } = string.Empty;
        public string ClientEmail { get; set; } = string.Empty;

        public int ItemCount { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public DateTime? Datetime { get; set; }
        public decimal TotalPrice { get; set; }
        public string Status { get; set; } = string.Empty;

        public List<OrderItemResponseDto> Items { get; set; } = new();
    }
}
