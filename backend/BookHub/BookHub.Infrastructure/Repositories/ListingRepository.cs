using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Listings;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class ListingRepository : IListingRepository
    {
        private readonly BookHubDbContext _context;

        public ListingRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<List<ListingResponseDto>> GetAllListingAsync(Guid libraryAdminId)
        {
            var libraryId = await _context.Libraries
                .Where(l => l.LibraryAdminId == libraryAdminId)
                .Select(l => (int?)l.LibraryId)
                .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");


            return await _context.ListedBooks
                .Where(lb => lb.ProviderId == libraryId)
                .Include(lb => lb.Book)
                .Select(lb => new ListingResponseDto
                {
                    ListingId = lb.ListedBookId,
                    BookId = lb.BookId,
                    BookTitle = lb.Book.Title,
                    Price = lb.Price,
                    Quantity = lb.Quantity,
                    RentCapability = lb.RentCapability,
                    RentPricePerWeek = lb.RentPricePerWeek,
                    Status = lb.Status
                })
                .ToListAsync();
        }

        public async Task<ListingResponseDto?> UpdateListingAsync(Guid libraryAdminId, UpdateListingRequestDto dto)
        {
            var libraryId = await _context.Libraries
                .Where(l => l.LibraryAdminId == libraryAdminId)
                .Select(l => (int?)l.LibraryId)
                .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");

            var listing = await _context.ListedBooks
                .Include(lb => lb.Book)
                .FirstOrDefaultAsync(bl => bl.ProviderId == libraryId && 
                bl.ListedBookId == dto.ListingId);

            if (listing == null)
                return null;

            listing.Price = dto.Price;
            listing.Quantity = dto.Quantity;
            listing.RentCapability = dto.RentCapability;
            listing.RentPricePerWeek = dto.RentPricePerWeek;

            if (dto.Quantity == 0 && dto.Status == "Active")
                listing.Status = "Out of Stock";
            else if (dto.Quantity > 0 && dto.Status == "Out of Stock")
                listing.Status = "Active";
            else
                listing.Status = dto.Status;

            await _context.SaveChangesAsync();

            return new ListingResponseDto
            {
                ListingId = listing.ListedBookId,
                BookId = listing.BookId,
                BookTitle = listing.Book.Title,
                Price = listing.Price,
                Quantity = listing.Quantity,
                RentCapability = listing.RentCapability,
                RentPricePerWeek = listing.RentPricePerWeek,
                Status = listing.Status
            };

        }
    }
}
