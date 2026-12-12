using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Library
{
    public int LibraryId { get; set; }

    public string Name { get; set; } = null!;

    public string? Phone { get; set; }

    public string? OpeningHours { get; set; }
    public Guid LibraryAdminId { get; set; }

    public virtual LibraryAdministrator LibraryAdmin { get; set; } = null!;

    public virtual ICollection<LibraryLocation> LibraryLocations { get; set; } = new List<LibraryLocation>();

    public virtual Provider LibraryNavigation { get; set; } = null!;
}
