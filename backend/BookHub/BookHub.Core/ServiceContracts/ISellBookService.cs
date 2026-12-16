using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.DTOs.SellBook;

namespace BookHub.Core.ServiceContracts
{
    public interface ISellBookService
    {
        Task<BookCatalogResponseDTO> GetBookCatalogsAsync();
        Task<int> SellBookAsync(SellBookRequestDTO request);
    }
}
