using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.BookCatalog;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class BookCatalogRepository : IBookCatalogRepository
    {
        private readonly BookHubDbContext _context;

        public BookCatalogRepository(BookHubDbContext context)
        {
            _context = context;
        }
        public async Task<List<BookCatalogResponseDto>> GetAllBooksAsync(Guid libraryAdminId)
        {
            var libraryId = await _context.Libraries
                            .Where(l => l.LibraryAdminId == libraryAdminId)
                            .Select(l => (int?)l.LibraryId)
                            .FirstOrDefaultAsync();

            var books = await _context.Books
                .Include(b => b.Categories)
                .Include(b => b.ListedBooks)
                .OrderBy(b => b.Title)
                .ToListAsync();

            return books.Select(b =>
            {
                var listing = libraryId.HasValue
                    ? b.ListedBooks.FirstOrDefault(lb => lb.ProviderId == libraryId.Value)
                    : null;

                return new BookCatalogResponseDto
                {
                    BookId = b.BookId,
                    Title = b.Title,
                    Author = b.Author,
                    Format = b.DigitalOrPhysical,
                    DigitalUrl = b.Url,
                    Categories = b.Categories.Select(c => new BookCategory
                    {
                        CategoryId = c.CategoryId,
                        CategoryName = c.CategoryName,
                        Description = c.Description
                    }).ToList(),
                    ListingStatus = listing?.Status ?? "Unlisted"
                };
            }).ToList();
        }
        public async Task<BookCatalogResponseDto> CreateBookAsync(Guid libraryAdminId, CreateBookRequestDto dto)
        {
            var libraryId = await _context.Libraries
                   .Where(l => l.LibraryAdminId == libraryAdminId)
                   .Select(l => (int?)l.LibraryId)
                   .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");

            var normalizedTitle = dto.Title.Trim();
            var normalizedAuthor = dto.Author.Trim();

            var categories = await _context.BookCategories
                .Include(bc => bc.Books)
                .Where(bc => dto.CategoryIds.Contains(bc.CategoryId))
                .ToListAsync();

            // Check if the book already exists in the global catalog
            var book = await _context.Books
                .Include(b => b.Categories)
                .FirstOrDefaultAsync(b =>
                    b.Title.ToLower() == normalizedTitle.ToLower() &&
                    b.Author.ToLower() == normalizedAuthor.ToLower() &&
                    b.DigitalOrPhysical == dto.Format.Trim());

            if (book == null)
            {
                book = new Book
                {
                    Title = normalizedTitle,
                    Author = normalizedAuthor,
                    DigitalOrPhysical = dto.Format,
                    Url = dto.Format == "Physical" ? null : dto.DigitalUrl?.Trim(),
                    Categories = categories
                };

                _context.Books.Add(book);
                await _context.SaveChangesAsync();
            }
            else
            {
                // Fill digital URL if the existing book record didn't have one
                if (dto.Format != "Physical" && string.IsNullOrWhiteSpace(book.Url) && !string.IsNullOrWhiteSpace(dto.DigitalUrl))
                {
                    book.Url = dto.DigitalUrl.Trim();
                    await _context.SaveChangesAsync();
                }
            }

            // Prevent the same library from listing the exact same book twice
            bool alreadyListed = await _context.ListedBooks
                .AnyAsync(lb => lb.BookId == book.BookId && lb.ProviderId == libraryId.Value);

            if (alreadyListed)
                throw new InvalidOperationException("This book is already listed in your library. Please update the existing listing instead.");

            var listedBook = new ListedBook
            {
                BookId = book.BookId,
                ProviderId = libraryId.Value,
                Price = dto.Price,
                Quantity = dto.Quantity,
                Status = dto.Quantity == 0 ? "Out of Stock" : dto.Status,
                RentCapability = dto.RentCapability,
                RentPricePerWeek = dto.RentCapability ? dto.RentPricePerWeek : 0
            };

            _context.ListedBooks.Add(listedBook);
            await _context.SaveChangesAsync();

            return new BookCatalogResponseDto
            {
                BookId = book.BookId,
                Title = book.Title,
                Author = book.Author,
                Format = book.DigitalOrPhysical,
                DigitalUrl = book.Url,
                Categories = book.Categories.Select(c => new BookCategory
                {
                    CategoryId = c.CategoryId,
                    CategoryName = c.CategoryName,
                    Description = c.Description
                }).ToList(),
                ListingStatus = listedBook.Status
            };
        }

        public async Task<bool> DeleteBookAsync(Guid libraryAdminId , int bookId)
        {
            var libraryId = await _context.Libraries
                            .Where(l => l.LibraryAdminId == libraryAdminId)
                            .Select(l => (int?)l.LibraryId)
                            .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");

            var listedBook = await _context.ListedBooks
                .Include(lb => lb.OrderItems)
                .Include(lb => lb.Rents)
                .FirstOrDefaultAsync(lb => lb.BookId == bookId && lb.ProviderId == libraryId.Value);

            if (listedBook == null)
                return false;

            // the problem here is if there existed orderitems or rents with the listed book 
            // so we can not delete the row from the listed book (refrential integrity)
            // so we will make it's status unlisted and the frontend team will have two options
            // first : delete the row from the listing in UI/UX 
            // second : keep it but make it's status Unlisted, as if the user want to list 
            // it again at another time
            if (listedBook.OrderItems.Any() || listedBook.Rents.Any())
            {
                listedBook.Status = "Unlisted";
            }
            else
            {
                _context.ListedBooks.Remove(listedBook);
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<BookCatalogResponseDto?> UpdateBookAsync(Guid libraryAdminId,UpdateBookRequestDto dto)
        {
            var libraryId = await _context.Libraries
                    .Where(l => l.LibraryAdminId == libraryAdminId)
                    .Select(l => (int?)l.LibraryId)
                    .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");

            var book = await _context.Books
                .Include(b => b.Categories)
                .Include(b => b.ListedBooks)
                .FirstOrDefaultAsync(b => b.BookId == dto.bookId);

            if (book == null)
                return null;

            var listing = book.ListedBooks.FirstOrDefault(lb => lb.ProviderId == libraryId.Value);
            if (listing == null)
                throw new UnauthorizedAccessException("You cannot edit a book that is not listed in your library.");

            var categories = await _context.BookCategories
                .Where(c => dto.CategoryIds.Contains(c.CategoryId))
                .ToListAsync();

            Book targetBook;

            if (book.ListedBooks.Count > 1)
            {
                targetBook = await FindOrCreateBookAsync(
                    dto.Title, dto.Author, dto.Format, dto.DigitalUrl, categories);

                if (targetBook.BookId != book.BookId &&
                    await _context.ListedBooks.AnyAsync(lb => lb.BookId == targetBook.BookId && lb.ProviderId == libraryId.Value))
                {
                    throw new InvalidOperationException("You already have another listing for this book.");
                }

                listing.BookId = targetBook.BookId;
            }
            else
            {
                var duplicateBook = await _context.Books
                    .Include(b => b.Categories)
                    .FirstOrDefaultAsync(b =>
                        b.BookId != book.BookId &&
                        b.Title.ToLower() == dto.Title.Trim().ToLower() &&
                        b.Author.ToLower() == dto.Author.Trim().ToLower() &&
                        b.DigitalOrPhysical == dto.Format);

                if (duplicateBook != null)
                {
                    if (await _context.ListedBooks.AnyAsync(lb => lb.BookId == duplicateBook.BookId && lb.ProviderId == libraryId.Value))
                        throw new InvalidOperationException("You already have another listing for this book.");

                    listing.BookId = duplicateBook.BookId;
                    _context.Books.Remove(book); 
                    targetBook = duplicateBook;
                }
                else
                {
                    book.Title = dto.Title.Trim();
                    book.Author = dto.Author.Trim();
                    book.DigitalOrPhysical = dto.Format;
                    book.Url = dto.Format == "Physical" ? null : dto.DigitalUrl?.Trim();

                    book.Categories.Clear();
                    foreach (var category in categories)
                        book.Categories.Add(category);

                    targetBook = book;
                }
            }

            await _context.SaveChangesAsync();

            return new BookCatalogResponseDto
            {
                BookId = targetBook.BookId,
                Title = targetBook.Title,
                Author = targetBook.Author,
                Format = targetBook.DigitalOrPhysical,
                DigitalUrl = targetBook.Url,
                Categories = targetBook.Categories.Select(c => new BookCategory
                {
                    CategoryId = c.CategoryId,
                    CategoryName = c.CategoryName,
                    Description = c.Description
                }).ToList(),
                ListingStatus = listing.Status
            };
        }

        private async Task<Book> FindOrCreateBookAsync(
    string title, string author, string format, string? digitalUrl, List<BookCategory> categories)
        {
            var normalizedTitle = title.Trim();
            var normalizedAuthor = author.Trim();
            var normalizedUrl = format == "Physical" ? null : digitalUrl?.Trim();

            var existingBook = await _context.Books
                .Include(b => b.Categories)
                .FirstOrDefaultAsync(b =>
                    b.Title.ToLower() == normalizedTitle.ToLower() &&
                    b.Author.ToLower() == normalizedAuthor.ToLower() &&
                    b.DigitalOrPhysical == format);

            if (existingBook != null)
            {
                if (format != "Physical" && string.IsNullOrWhiteSpace(existingBook.Url) && !string.IsNullOrWhiteSpace(normalizedUrl))
                {
                    existingBook.Url = normalizedUrl;
                    await _context.SaveChangesAsync();
                }
                return existingBook;
            }

            var newBook = new Book
            {
                Title = normalizedTitle,
                Author = normalizedAuthor,
                DigitalOrPhysical = format,
                Url = normalizedUrl,
                Categories = categories
            };

            _context.Books.Add(newBook);
            await _context.SaveChangesAsync();
            return newBook;
        }
    }
}
