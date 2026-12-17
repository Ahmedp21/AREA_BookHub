using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.SellBook
{
    public class BookCatalogDTO
    {
        public string BookName { get; set; }
        public string AuthorName { get; set; }
        public List<string> Categories { get; set; }
        public string Description { get; set; }
        public string Format { get; set; }
    }
}
