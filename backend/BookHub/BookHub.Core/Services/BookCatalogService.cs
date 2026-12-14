using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.BookCatalog;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class BookCatalogService : IBookCatalogService
    {
        private readonly IBookCatalogRepository _bookCatalogRepository;

        public BookCatalogService(IBookCatalogRepository bookCatalogRepository)
        {
            _bookCatalogRepository = bookCatalogRepository;
        }

        public async Task<List<BookCatalogResponseDto>> GetAllBooksAsync(Guid libraryAdminId)
        {
            return await _bookCatalogRepository.GetAllBooksAsync(libraryAdminId);
        }
        public async Task<BookCatalogResponseDto> CreateBookAsync(Guid libraryAdminId, CreateBookRequestDto dto)
        {
            if ((dto.Format == "Digital" || dto.Format == "Both") && string.IsNullOrWhiteSpace(dto.DigitalUrl))
                throw new InvalidOperationException("Digital URL is required when format is Digital or Both.");

            if (dto.RentCapability && dto.RentPricePerWeek <= 0)
                throw new InvalidOperationException("Rent price per week must be greater than 0 when rent capability is enabled.");

            return await _bookCatalogRepository.CreateBookAsync(libraryAdminId, dto);
        }

        public async Task<bool> DeleteBookAsync(Guid libraryAdminId, int bookId)
        {
            return await _bookCatalogRepository.DeleteBookAsync(libraryAdminId, bookId);
        }
        public async Task<BookCatalogResponseDto?> UpdateBookAsync(Guid libraryAdminId, UpdateBookRequestDto dto)
        {
            if ((dto.Format == "Digital" || dto.Format == "Both") && string.IsNullOrWhiteSpace(dto.DigitalUrl))
                throw new InvalidOperationException("Digital URL is required when format is Digital or Both.");

            return await _bookCatalogRepository.UpdateBookAsync(libraryAdminId, dto);
        }
    }
}
