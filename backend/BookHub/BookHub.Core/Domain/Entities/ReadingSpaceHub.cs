using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class ReadingSpaceHub
{
    public int HubId { get; set; }

    public decimal PricePerHour { get; set; }

    public int Capacity { get; set; }

    public virtual Hub Hub { get; set; } = null!;
}
