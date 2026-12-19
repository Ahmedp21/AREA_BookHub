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

        public async Task<List<Book>> GetAllBooksAsync()
        {
            var bookIds = (await _context.Books
                .FromSqlRaw("EXEC sp_GetAllBooks")
                .AsNoTracking()
                .ToListAsync())
                .Select(b => b.BookId)
                .ToList();

            if (bookIds.Count == 0)
                return new List<Book>();

            return await _context.Books
                .Where(b => bookIds.Contains(b.BookId))
                .Include(b => b.Categories)
                .Include(b => b.ListedBooks)
                    .ThenInclude(lb => lb.Provider)
                        .ThenInclude(p => p.Library)
                            .ThenInclude(l => l!.LibraryLocations)
                .Include(b => b.ListedBooks)
                    .ThenInclude(l => l.Provider)
                        .ThenInclude(p => p.Client)
                            .ThenInclude(c => c!.ClientNavigation)
                .ToListAsync();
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
