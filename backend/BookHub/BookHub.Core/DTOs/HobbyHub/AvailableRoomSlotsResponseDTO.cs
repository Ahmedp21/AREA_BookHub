using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.HobbyHub
{
    public class AvailableRoomSlotsResponseDTO
    {
        public int ListingId { get; set; }
        public DateOnly Date { get; set; }

        public List<AvailableRoomSlotDTO> Slots { get; set; } = new();
    }
}
