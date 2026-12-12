using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Hub
{
    public int HubId { get; set; }

    public string HubName { get; set; } = null!;

    public string? Phone { get; set; }

    public string? OpeningHours { get; set; }

    public Guid HubAdminId { get; set; }

    public virtual ICollection<BookingListed> BookingListeds { get; set; } = new List<BookingListed>();

    public virtual HobbyHub? HobbyHub { get; set; }

    public virtual HubAdministrator HubAdmin { get; set; } = null!;

    public virtual ReadingSpaceHub? ReadingSpaceHub { get; set; }

    public virtual ICollection<HubLocation> HubLocations { get; set; } = new List<HubLocation>();
}
