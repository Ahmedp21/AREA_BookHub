using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Equipment
{
    public int EquipmentId { get; set; }

    public string Name { get; set; } = null!;

    public virtual ICollection<AvailableEquipment> AvailableEquipments { get; set; } = new List<AvailableEquipment>();
}
