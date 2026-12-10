using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Provider
{
    public int ProviderId { get; set; }

    public string Type { get; set; } = null!;

    public virtual Client? Client { get; set; }

    public virtual Library? Library { get; set; }

    public virtual ICollection<ListedBook> ListedBooks { get; set; } = new List<ListedBook>();
}
