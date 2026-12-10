using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class LibraryLocation
{
    public int LibraryId { get; set; }

    public string LibraryLocation1 { get; set; } = null!;

    public virtual Library Library { get; set; } = null!;
}
