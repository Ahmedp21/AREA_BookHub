using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.DTOs.SellBook;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface ISellBookRepository
    {
        Task<BookCatalogResponseDTO> GetBookCatalogsAsync();
        Task<int> SellBookAsync(SellBookRequestDTO request);
    }
}
