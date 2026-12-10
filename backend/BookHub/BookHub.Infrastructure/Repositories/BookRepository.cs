using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class BookRepository : IBookRepository
    {
        private readonly BookHubDbContext _context;
        
        public BookRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<List<Book>> GetAllBooksAsync(string? search = null, string? category = null, string? tab = null)
        {
            var query = _context.Books
                .Include(b => b.Categories)
                .Include(b => b.ListedBooks)
                    .ThenInclude(l => l.Provider)
                        .ThenInclude(p => p.Library)
                .Include(b => b.ListedBooks)
                    .ThenInclude(l => l.Provider)
                        .ThenInclude(p => p.Client)
                            .ThenInclude(c => c!.ClientNavigation)
                .AsQueryable();

            // filters the search by the titles , authors , categories

            if(!String.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();

                query = query.Where(b =>
                    b.Title.ToLower().Contains(term) ||
                    b.Author.ToLower().Contains(term) ||
                    b.Categories.Any(c => c.CategoryName.ToLower().Contains(term)));
            }

            if(!String.IsNullOrWhiteSpace(category) && !(category == "All"))
            {
                var cat = category.Trim().ToLower();
                query = query.Where(b => b.Categories.Any(c => c.CategoryName.ToLower() == cat));
            }

            if(!String.IsNullOrWhiteSpace(tab))
            {
                switch(tab.Trim().ToLower())
                {
                    case "read":
                        query = query.Where(b => !String.IsNullOrEmpty(b.Url) || b.DigitalOrPhysical.ToLower() != "physical");
                        break;

                    case "buy":
                        query = query.Where(b => b.ListedBooks.Any(l => l.Quantity > 0 && l.Price > 0));
                        break;

                    case "borrow":
                        query = query.Where(b => b.ListedBooks.Any(l => l.Quantity > 0 && l.RentCapability));
                        break;
                }
            }

            return await query.ToListAsync();
        }

        public async Task<Book?> GetBookByIdAsync(int bookId)
        {
            return await _context.Books
                .Include(b => b.Categories)
                .Include(b => b.ListedBooks)
                    .ThenInclude(l => l.Provider)
                        .ThenInclude(p => p.Library)
                .Include(b => b.ListedBooks)
                    .ThenInclude(l => l.Provider)
                        .ThenInclude(p => p.Client)
                            .ThenInclude(c => c!.ClientNavigation)
                .FirstOrDefaultAsync(b => b.BookId == bookId);
        }
    }
}
