using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.ReadingSpaces
{
    public class CreateReadingSpaceBookingDto
    {
        //public Guid ClientId { get; set; }
        public int ListingId { get; set; }
        public DateOnly Date { get; set; }
        public TimeOnly StartTime { get; set; }
        public int DurationHours { get; set; }
        public int ReadersCount { get; set; } = 1;
    }
}
