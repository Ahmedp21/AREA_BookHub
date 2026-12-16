using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.SellBook
{
    public class BookCatalogResponseDTO
    {
        public List<BookCatalogDTO> BookCatalogs { get; set; }
        public List<string> AllCategories { get; set; }
    }
}
