using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Reading_Space_Admin
{

    public class ReadingSpaceSlotResponseDto
    {
        public int ListingId { get; set; }

        public string Type { get; set; } = null!;

        public string SpaceName { get; set; } = null!;

        public DateOnly Date { get; set; }

        public int AvailablePlaces { get; set; }

        public decimal PricePerHour { get; set; }

        public bool IsClosed { get; set; }
    }

}
