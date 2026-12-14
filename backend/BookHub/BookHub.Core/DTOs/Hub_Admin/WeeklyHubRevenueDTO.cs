using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class WeeklyHubRevenueDTO
    {
        public DateOnly Date { get; set; }

        public decimal Revenue { get; set; }
    }
}
