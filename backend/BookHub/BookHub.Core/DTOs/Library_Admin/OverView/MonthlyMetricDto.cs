using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.OverView
{
    public class MonthlyMetricDto
    {
        public string Month { get; set; } = string.Empty; // e.g., "Jul", "Aug"
        public int Count { get; set; }
    }
}
