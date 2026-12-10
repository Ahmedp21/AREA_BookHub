using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Transaction
{
    public int OrderId { get; set; }

    public DateTime Datetime { get; set; }

    public string PaymentMethod { get; set; } = null!;

    public int TotalQuantity { get; set; }

    public decimal TotalPrice { get; set; }

    public virtual Order Order { get; set; } = null!;
}
