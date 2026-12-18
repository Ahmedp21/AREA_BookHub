using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class RescheduleBookingRequestDto
    {
        public int? NewListingId { get; set; } 

        [Required]
        public DateOnly NewDate { get; set; }

        [Required]
        public TimeOnly NewStartTime { get; set; }

        [Range(1, 24, ErrorMessage = "Duration must be between 1 and 24 hours.")]
        public int DurationHours { get; set; }

        [Range(1, 500, ErrorMessage = "Readers count must be at least 1.")]
        public int? ReadersCount { get; set; }
    }
}
