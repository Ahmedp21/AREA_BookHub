using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Books;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class BookService : IBookService
    {
        private readonly IBookRepository _bookRepository;

        public BookService(IBookRepository bookRepository)
        {
            _bookRepository = bookRepository;
        }
        public async Task<List<BookResponseDto>> GetAllBookAsync()
        {
            var books = await _bookRepository.GetAllBooksAsync();
            return books.Select(MapToDto).ToList();
        }
        public async Task<BookResponseDto?> GetBookByIdAsync(int bookId)
        {
            var book = await _bookRepository.GetBookByIdAsync(bookId);
            return book == null ? null : MapToDto(book);
        }
        private static BookResponseDto MapToDto(Book book)
        {
            var activeListings = book.ListedBooks
                .Where(l => l.Quantity > 0)
                .Select(l => new ListedBookDto
                {
                    ListedBookId = l.ListedBookId,
                    ProviderId = l.ProviderId,
                    ProviderType = l.Provider?.Type ?? "Unknown",
                    ProviderName = ResolverProviderName(l.Provider),
                    Status = l.Status,
                    Price = l.Price,
                    Quantity = l.Quantity,
                    RentCapability = l.RentCapability,
                    RentPricePerWeek = l.RentPricePerWeek,
                    Locations = l.Provider?.Library != null
                                ? l.Provider.Library.LibraryLocations
                                    .Select(loc => loc.LibraryLocation1)
                                    .ToList()
                                : null,
                    Phone = l.Provider?.Library?.Phone ?? 
                    l.Provider?.Client?.ClientNavigation?.PhoneNumber ?? string.Empty,
                    Street = l.Provider?.Library == null ? l.Provider?.Client?.ClientNavigation.Street : null,
                    City = l.Provider?.Library == null ? l.Provider?.Client?.ClientNavigation.City : null
                })
                .ToList();

            return new BookResponseDto
            {
                BookId = book.BookId,
                Title = book.Title,
                Author = book.Author,
                Url = book.Url,
                Description = book.Description,
                DigitalOrPhysical = book.DigitalOrPhysical,
                Categories = book.Categories.Select(c => c.CategoryName).ToList(),
                Listings = activeListings,
                CheapestPrice = activeListings.Any() ? activeListings.Min(l => l.Price) : null,
                IsRentable = activeListings.Any(l => l.RentCapability),
                CheapestRentPricePerWeek = activeListings.Any(l => l.RentCapability) 
                ? activeListings.Where(l => l.RentCapability)
                .Min(l => l.RentPricePerWeek) : null
            };
        }

        private static string ResolverProviderName(Provider? provider)
        {
            if (provider == null)
                return "Unknown Provider";

            if (provider.Library != null)
                return provider.Library.Name;

            if (provider.Client != null)
                return $"{provider.Client.ClientNavigation.Fname} {provider.Client.ClientNavigation.Lname}".Trim();
            
            // in case if all the provider is not null and dose not has library or client 
            
            return $"Provider {provider.ProviderId}";
        }
    }
}
