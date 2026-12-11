using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class HubLocation
{
    public int HubId { get; set; }

    public string Location { get; set; } = null!;

    public virtual Library Library { get; set; } = null!;
}
