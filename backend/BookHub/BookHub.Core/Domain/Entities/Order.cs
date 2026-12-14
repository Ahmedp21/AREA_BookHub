using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Order
{
    public int OrderId { get; set; }

    public Guid ClientId { get; set; }

    public int ItemCount { get; set; }

    public string Status { get; set; } = "Completed";
    public virtual Client Client { get; set; } = null!;

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();

    public virtual Transaction? Transaction { get; set; }
}
