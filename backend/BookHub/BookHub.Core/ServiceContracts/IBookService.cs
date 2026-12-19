using BookHub.Core.DTOs.Books;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface IBookService
    {
        Task<List<BookResponseDto>> GetAllBookAsync();

        Task<BookResponseDto?> GetBookByIdAsync(int bookId);
    }
}
