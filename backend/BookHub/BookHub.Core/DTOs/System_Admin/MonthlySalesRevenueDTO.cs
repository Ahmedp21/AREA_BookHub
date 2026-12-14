using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.System_Admin
{
    public class MonthlySalesRevenueDTO
    {
        public string Month { get; set; } = null!;
        public decimal Revenue { get; set; }
    }
}
