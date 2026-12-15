using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HubListingDTO
    {
        public int ListingId { get; set; }
        public int HubId { get; set; }
        public string RoomName { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public int AvailablePlaces { get; set; }
        public decimal Price { get; set; }
        public bool IsClosed { get; set; }
    }

    public class AddSlotDTO
    {
        public string RoomName { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public int AvailablePlaces { get; set; }
        public decimal Price { get; set; }
    }

    public class UpdateListingDTO
    {
        public int AvailablePlaces { get; set; }
        public decimal Price { get; set; }
        public DateOnly Date { get; set; }
    }
}
