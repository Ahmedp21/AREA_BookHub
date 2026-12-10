using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class NormalBooking
{
    public int BookingId { get; set; }

    public virtual Booking Booking { get; set; } = null!;
}
