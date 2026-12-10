using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class HobbyCategory
{
    public int CategoryId { get; set; }

    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    public virtual ICollection<HobbyHub> Hubs { get; set; } = new List<HobbyHub>();
}
