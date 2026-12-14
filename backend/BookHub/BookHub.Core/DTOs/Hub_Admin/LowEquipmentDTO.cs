using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class LowEquipmentDTO
    {
        public int AvailableEquipmentId { get; set; }

        public string EquipmentName { get; set; } = null!;

        public int RemainingQuantity { get; set; }
    }
}
