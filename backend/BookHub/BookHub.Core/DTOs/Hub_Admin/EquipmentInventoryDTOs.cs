using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class AvailableEquipmentDTO //Booked_Quantity	Free Now
    {
        public int AvailableEquipmentId { get; set; }
        public int EquipmentId { get; set; }
        public string EquipmentName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal PricePerHour { get; set; }
        public int BookedQuantity { get; set; }
        public int FreeNow { get; set; }
    }

    public class AddEquipmentDTO
    {
        public int EquipmentId { get; set; }
        public int Quantity { get; set; }
        public decimal PricePerHour { get; set; }
    }

    public class UpdateEquipmentDTO
    {
        public int Quantity { get; set; }
        public decimal PricePerHour { get; set; }
    }
}
