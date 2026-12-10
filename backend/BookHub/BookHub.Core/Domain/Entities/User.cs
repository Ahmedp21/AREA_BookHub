using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class User : IdentityUser<Guid>
{
    public string Fname { get; set; } = null!;

    public string Lname { get; set; } = null!;

    public string? City { get; set; }

    public string? Street { get; set; }

    public string AccountStatus { get; set; } = null!;

    public DateTime RegistrationDate { get; set; }

    public virtual Client? Client { get; set; }

    public virtual HubAdministrator? HubAdministrator { get; set; }

    public virtual LibraryAdministrator? LibraryAdministrator { get; set; }

    public virtual SystemAdministrator? SystemAdministrator { get; set; }
}
