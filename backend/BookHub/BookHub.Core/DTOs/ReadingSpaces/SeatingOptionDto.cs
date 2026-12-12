using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.ReadingSpaces
{
    /// <summary>
    /// The seating's type and its available number for each booking listed
    /// </summary>
    public class SeatingOptionDto
    {
        public int ListingId { get; set; }
        public string Type { get; set; } = null!;
        public int AvailablePlaces { get; set; }
    }
}
