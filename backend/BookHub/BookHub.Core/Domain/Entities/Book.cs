using System;
using System.Collections.Generic;

namespace BookHub.Core.Domain.Entities;

public partial class Book
{
    public int BookId { get; set; }

    public string Title { get; set; } = null!;

    public string Author { get; set; } = null!;

    public string? Url { get; set; }

    public string? Description { get; set; }

    public string DigitalOrPhysical { get; set; } = null!;

    public virtual ICollection<ListedBook> ListedBooks { get; set; } = new List<ListedBook>();

    public virtual ICollection<BookCategory> Categories { get; set; } = new List<BookCategory>();
}
