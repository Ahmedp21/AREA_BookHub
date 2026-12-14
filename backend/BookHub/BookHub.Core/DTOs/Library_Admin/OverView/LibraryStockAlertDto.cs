using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.OverView
{
    public class LibraryStockAlertDto
    {
        public int ListedBookId { get; set; }
        public string BookTitle { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public string Status { get; set; } = string.Empty; // "Out of Stock" or "Low Stock"
    }
}
