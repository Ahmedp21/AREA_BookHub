using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals
{
    public class RentalsOverviewResponseDto
    {
        public int OverdueCount { get; set; }
        public List<RentResponseDto> Rentals { get; set; } = new();
    }
}
