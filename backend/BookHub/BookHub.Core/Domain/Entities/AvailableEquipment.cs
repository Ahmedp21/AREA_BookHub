using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class AvailableEquipment
{
    public int AvailableEquipmentId { get; set; }

    public int HubId { get; set; }

    public int EquipmentId { get; set; }

    public int Quantity { get; set; }

    public decimal PricePerHour { get; set; }

    public virtual ICollection<BookingInclude> BookingIncludes { get; set; } = new List<BookingInclude>();

    public virtual Equipment Equipment { get; set; } = null!;

    public virtual HobbyHub Hub { get; set; } = null!;
}
