using BookHub.Core.DTOs.Library_Admin.BookCatalog;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IBookCatalogRepository
    {
        Task<List<BookCatalogResponseDto>> GetAllBooksAsync(Guid libraryAdminId);
        Task<BookCatalogResponseDto> CreateBookAsync(Guid libraryAdminId , CreateBookRequestDto dto);
        Task<BookCatalogResponseDto?> UpdateBookAsync(Guid libraryAdminId,UpdateBookRequestDto dto);
        Task<bool> DeleteBookAsync(Guid libraryAdminId , int bookId);
    }
}
