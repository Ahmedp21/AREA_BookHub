using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class SystemAdministrator
{
    public Guid UserId { get; set; }

    public virtual User User { get; set; } = null!;
}
