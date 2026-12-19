using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals
{
    public class CreateWalkInRentRequestDto
    {
        [Required(ErrorMessage = "Listing is required.")]
        public int ListingId { get; set; }

        [Required(ErrorMessage = "Borrower name is required.")]
        public string BorrowerName { get; set; } = null!;

        [Required(ErrorMessage = "Borrower email is required.")]
        [EmailAddress(ErrorMessage = "Invalid email format.")]
        public string BorrowerEmail { get; set; } = null!;

        [Required(ErrorMessage = "Start date is required.")]
        public DateOnly StartDate { get; set; }

        [Required(ErrorMessage = "End date is required.")]
        public DateOnly EndDate { get; set; }

        [Required]
        public string PaymentMethod { get; set; } = null!;
    }
}
