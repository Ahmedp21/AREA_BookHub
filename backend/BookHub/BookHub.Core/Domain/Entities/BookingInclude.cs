using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class BookingInclude
{
    public int BookingId { get; set; }

    public int AvailableEquipmentId { get; set; }

    public int BookedQuantity { get; set; }

    public virtual AvailableEquipment AvailableEquipment { get; set; } = null!;

    public virtual HobbyBooking Booking { get; set; } = null!;
}
