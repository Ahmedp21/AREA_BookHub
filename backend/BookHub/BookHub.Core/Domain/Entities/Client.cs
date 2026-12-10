using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Client
{
    public Guid ClientId { get; set; }

    public int ProviderId { get; set; }

    public virtual ICollection<Booking> Bookings { get; set; } = new List<Booking>();

    public virtual User ClientNavigation { get; set; } = null!;

    public virtual ICollection<Order> Orders { get; set; } = new List<Order>();

    public virtual Provider Provider { get; set; } = null!;

    public virtual ICollection<Rent> Rents { get; set; } = new List<Rent>();
}
