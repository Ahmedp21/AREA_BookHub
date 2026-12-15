using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class AllClientBookingDTO
    {
        public int ReadingSpacesCount { get; set; }
        public int HobbyRoomsCount { get; set; }

        public List<ClientBookingDTO> ReadingSpaces { get; set; } = new();
        public List<ClientBookingDTO> HobbyRooms { get; set; } = new();
    }
}
