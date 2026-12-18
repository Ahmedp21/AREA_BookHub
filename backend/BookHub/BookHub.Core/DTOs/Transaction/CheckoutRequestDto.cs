using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Transaction
{
    public class CheckoutRequestDto
    {
        [Required]
        public string PaymentMethod { get; set; } = null!; // "Cash" or "Card"

        [Required]
        [MinLength(1, ErrorMessage = "Cart cannot be empty.")]
        public List<CartCheckoutItemDto> Items { get; set; } = new();
    }

    public class CartCheckoutItemDto
    {
        [Required]
        public int ListedBookId { get; set; }

        [Required]
        public string Type { get; set; } = null!; // "Purchase" or "Rent"

        // for Purchase only
        public int Quantity { get; set; } = 1;

        // for rent only
        public DateOnly? StartDate { get; set; }
        public DateOnly? EndDate { get; set; }
    }

    public class CheckoutResponseDto
    {
        public int? OrderId { get; set; } 
        public List<int> RentIds { get; set; } = new(); 
        public string PaymentMethod { get; set; } = null!;
        public int TotalItems { get; set; }
        public decimal TotalPrice { get; set; }
    }
}
