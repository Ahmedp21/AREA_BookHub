using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class OrderItem
{
    public int OrderItemId { get; set; }

    public int ListedBookId { get; set; }

    public int OrderId { get; set; }

    public int Quantity { get; set; }

    public virtual ListedBook ListedBook { get; set; } = null!;

    public virtual Order Order { get; set; } = null!;
}
