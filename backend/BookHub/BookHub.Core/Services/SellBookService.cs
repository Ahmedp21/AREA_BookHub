using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.SellBook;
using BookHub.Core.ServiceContracts;

namespace BookHub.Core.Services
{
    
    public class SellBookService :ISellBookService
    {
        private readonly ISellBookRepository _SellBookRepository;

        public SellBookService(ISellBookRepository SellBookRepository)
        {
            _SellBookRepository = SellBookRepository;
        }

        public async Task<BookCatalogResponseDTO> GetBookCatalogsAsync()
        {
            return await _SellBookRepository.GetBookCatalogsAsync();
        }
        public async Task<int> SellBookAsync(SellBookRequestDTO request)
        {
            return await _SellBookRepository.SellBookAsync(request);
        }

    }
}
