using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class HubAdministrator
{
    public Guid HubAdminId { get; set; }

    public virtual ICollection<Hub> Hubs { get; set; } = new List<Hub>();

    public virtual User User { get; set; } = null!;
}
