using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class HobbyHub
{
    public int HubId { get; set; }

    public virtual ICollection<AvailableEquipment> AvailableEquipments { get; set; } = new List<AvailableEquipment>();

    public virtual Hub Hub { get; set; } = null!;

    public virtual ICollection<Room> Rooms { get; set; } = new List<Room>();

    public virtual ICollection<HobbyCategory> Categories { get; set; } = new List<HobbyCategory>();
}
