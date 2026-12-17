using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.SellBook;
using BookHub.Infrastructure.Persistence;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace BookHub.Infrastructure.Repositories
{
    public class SellBookRepository:ISellBookRepository
    {
        private readonly BookHubDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public SellBookRepository(BookHubDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<BookCatalogResponseDTO> GetBookCatalogsAsync()
        {
            // 1. Get all books with their associated categories
            var books = await _context.Books
                .Select(b => new BookCatalogDTO
                {
                    BookName = b.Title,
                    AuthorName = b.Author,
                    Categories = b.Categories
                        .Select(c => c.CategoryName)
                        .ToList(),
                    Description = b.Description,
                    Format = b.DigitalOrPhysical
                })
                .ToListAsync();

            // 2. Get all available categories in the database
            var categories = await _context.BookCategories
                .Select(c => c.CategoryName)
                .ToListAsync();

            // 3. Return response
            return new BookCatalogResponseDTO
            {
                BookCatalogs = books,
                AllCategories = categories
            };
        }

        private async Task<int> BookExist(string bookname, string authorname) // return 0 if book was not existing
        {
            return await _context.Books
            .Where(b => b.Title == bookname && b.Author == authorname)
            .Select(b => b.BookId)
            .FirstOrDefaultAsync(); // return 0 if null was sent

        }            
        public async Task<int> SellBookAsync(SellBookRequestDTO request)
        {
            var userId = _httpContextAccessor.HttpContext?
                .User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userId, out Guid clientId))
                throw new UnauthorizedAccessException("User is not authenticated.");


            int bookid = await BookExist(request.BookTitle, request.AuthorName);

            if(bookid == 0)
            {
                var book = new Book
                {
                    Author = request.AuthorName,
                    Title = request.BookTitle,
                    Url = request.URL,
                    DigitalOrPhysical = request.Format
                };
                _context.Books.Add(book);

                await _context.SaveChangesAsync();

                bookid = book.BookId; // get the newly generated id
            }


            int provId = await _context.Clients
                .Where(c => c.ClientId == clientId)
                .Select(c => c.ProviderId)
                .FirstOrDefaultAsync();

            if(provId == 0)
                throw new UnauthorizedAccessException("User is not authenticated.");

            var listedbook = new ListedBook
            {
                BookId = bookid,
                ProviderId = provId,
                Status = request.Status,
                Price = request.SalePrice,
                Quantity = request.Quantity,
                RentCapability = request.RentCapability,
                RentPricePerWeek = request.RentPricePerWeek
            };

            _context.ListedBooks.Add(listedbook);

            await _context.SaveChangesAsync();

            return listedbook.ListedBookId;
        }
    }
}
