using BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals
{
    public class RentResponseDto
    {
        public int RentId { get; set; }
        public int ListingId { get; set; }
        public string BookTitle { get; set; } = string.Empty;

        public Guid BorrowerId { get; set; }
        public string BorrowerName { get; set; } = string.Empty;
        public string BorrowerEmail { get; set; } = string.Empty;

        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }

        public decimal WeeklyRate { get; set; }
        public decimal TotalPrice { get; set; }

        // "Pending", "Active", "Overdue", "Returned", "Rejected"
        public string Status { get; set; } = string.Empty;
    }
}
