using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.OverView
{
    public class LibraryRecentActivityDto
    {
        public string Description { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public string ActivityType { get; set; } = string.Empty; // "Order", "Rental", "Overdue"
    }
}
