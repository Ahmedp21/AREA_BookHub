using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Booking
{
    public int BookingId { get; set; }

    public Guid ClientId { get; set; }

    public int ListingId { get; set; }

    public DateOnly Date { get; set; }

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    public decimal TotalPrice { get; set; }

    public int BookedPlaces { get; set; }

    public string status { get; set; } = "Confirmed";
    public virtual Client Client { get; set; } = null!;

    public virtual HobbyBooking? HobbyBooking { get; set; }

    public virtual BookingListed Listing { get; set; } = null!;

    public virtual NormalBooking? NormalBooking { get; set; }
}
