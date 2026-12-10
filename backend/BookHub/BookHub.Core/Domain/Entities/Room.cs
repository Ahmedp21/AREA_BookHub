using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Room
{
    public int HubId { get; set; }

    public string Name { get; set; } = null!;

    public int Capacity { get; set; }

    public decimal PricePerHour { get; set; }

    public virtual HobbyHub Hub { get; set; } = null!;
}
