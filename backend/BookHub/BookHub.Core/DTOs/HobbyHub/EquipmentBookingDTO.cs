using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.HobbyHub
{
    public class EquipmentBookingDTO
    {
        public int AvailableEquipmentId { get; set; }

        public string EquipmentName { get; set; }
        public int Quantity { get; set; }
        public decimal PricePerHour { get; set; }
    }
}
