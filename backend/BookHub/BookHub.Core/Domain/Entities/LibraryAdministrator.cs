using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class LibraryAdministrator
{
    public Guid LibraryAdminId { get; set; }

    public virtual ICollection<Library> Libraries { get; set; } = new List<Library>();

    public virtual User User { get; set; } = null!;
}
