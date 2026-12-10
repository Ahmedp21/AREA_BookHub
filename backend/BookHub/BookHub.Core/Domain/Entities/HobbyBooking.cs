using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class HobbyBooking
{
    public int BookingId { get; set; }

    public virtual Booking Booking { get; set; } = null!;

    public virtual ICollection<BookingInclude> BookingIncludes { get; set; } = new List<BookingInclude>();
}
