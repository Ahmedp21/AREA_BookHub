using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientRentalResponseDto
    {
        public int RentId { get; set; }
        public int ListedBookId { get; set; }
        public int BookId { get; set; }

        public string Url { get; set; } = null!;
        public string BookTitle { get; set; } = string.Empty;
        public string Author { get; set; } = string.Empty;
        public string Format { get; set; } = string.Empty; // "Physical", "Digital", "Both"
        public string ProviderName { get; set; } = string.Empty;

        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }
        public decimal WeeklyPrice { get; set; }
        public decimal TotalPrice { get; set; }

        // "Pending Start", "Active Rent", "Due Soon", "Expired", "Cancelled"
        public string DisplayStatus { get; set; } = string.Empty;
        public int? DaysRemaining { get; set; }

        public bool HasSoftCopy { get; set; }
        public bool CanOpenSoftCopy { get; set; }
        public bool CanRenew { get; set; }
        public bool CanCancel { get; set; }
    }
}
