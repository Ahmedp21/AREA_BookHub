using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class BookingListed
{
    public int ListingId { get; set; }

    public int HubId { get; set; }

    public string Type { get; set; } = null!;

    public int AvailablePlaces { get; set; }
    public bool IsClosed { get; set; } = false;
    public DateOnly Date { get; set; }

    public virtual ICollection<Booking> Bookings { get; set; } = new List<Booking>();

    public string? RoomName { get; set; }
    public virtual Hub Hub { get; set; } = null!;
}
