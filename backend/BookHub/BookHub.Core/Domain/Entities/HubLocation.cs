using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class HubLocation
{
    public int LibraryId { get; set; }

    public string LibraryLocation { get; set; } = null!;

    public virtual Library Library { get; set; } = null!;
}
