using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class WeeklyHubBookingsDTO
    {
        public DateOnly Date { get; set; }

        public int BookingsCount { get; set; }
    }
}
