using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class ListedBook
{
    public int ListedBookId { get; set; }

    public int BookId { get; set; }

    public int ProviderId { get; set; }

    public string Status { get; set; } = null!; //  Active, Out of Stock, Unlisted

    public decimal Price { get; set; }

    public int Quantity { get; set; }

    public bool RentCapability { get; set; }

    public decimal RentPricePerWeek { get; set; }

    public virtual Book Book { get; set; } = null!;

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();

    public virtual Provider Provider { get; set; } = null!;

    public virtual ICollection<Rent> Rents { get; set; } = new List<Rent>();
}
