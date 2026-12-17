using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.ReadingSpaces
{
    public class ReadingSpaceResponseDto
    {
        public int HubId { get; set; }
        public string HubName { get; set; } = null!;
        public string? Phone { get; set; }
        public string? OpeningHours { get; set; }
        public decimal PricePerHour { get; set; }
        public int Capacity { get; set; }
        public List<string> Locations { get; set; } = new();
        public List<SeatingOptionDto> SeatingOptions { get; set; } = new();
        public List<DateOnly> AvailableDates { get; set; } = new();
    }
}
