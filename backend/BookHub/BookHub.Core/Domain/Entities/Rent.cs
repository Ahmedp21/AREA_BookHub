using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace BookHub.Core.Domain.Entities;

public partial class Rent
{
    public int RentId { get; set; }

    public Guid ClientId { get; set; }

    public int ListedBookId { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public decimal WeeklyPrice { get; set; }

    public decimal TotalPrice { get; set; }

    [Column("Payment_Method")]
    public string PaymentMethod { get; set; } = null!;

    public string Status { get; set; } = "Pending";

    public virtual Client Client { get; set; } = null!;

    public virtual ListedBook ListedBook { get; set; } = null!;
}
