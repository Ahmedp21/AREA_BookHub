using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals;
using BookHub.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class RentRepository : IRentRepository
    {
        private readonly BookHubDbContext _context;
        private readonly UserManager<User> _userManager;

        public RentRepository(BookHubDbContext context, UserManager<User> userManager)
        {
            _context = context;
            _userManager = userManager;
        }

        private async Task<int> GetLibraryIdAsync(Guid libraryAdminId)
        {
            var libraryId = await _context.Libraries
                .Where(l => l.LibraryAdminId == libraryAdminId)
                .Select(l => (int?)l.LibraryId)
                .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");

            return libraryId.Value;
        }

        private static RentResponseDto MapToDto(Rent r, DateOnly today)
        {
            var weeklyRate = r.ListedBook?.RentPricePerWeek ?? 0m;
            var days = Math.Max(1, r.EndDate.DayNumber - r.StartDate.DayNumber);
            var weeks = Math.Max(1, (int)Math.Ceiling(days / 7.0));
            var total = r.TotalPrice > 0 ? r.TotalPrice : weeklyRate * weeks;

            var effectiveStatus = string.Equals(r.Status, "Active", StringComparison.OrdinalIgnoreCase) && r.EndDate < today
                ? "Overdue"
                : r.Status;

            return new RentResponseDto
            {
                RentId = r.RentId,
                ListingId = r.ListedBookId,
                BookTitle = r.ListedBook?.Book.Title ?? string.Empty,
                BorrowerId = r.ClientId,
                BorrowerName = $"{r.Client.ClientNavigation.Fname} {r.Client.ClientNavigation.Lname}".Trim(),
                BorrowerEmail = r.Client.ClientNavigation.Email ?? string.Empty,
                StartDate = r.StartDate,
                EndDate = r.EndDate,
                WeeklyRate = weeklyRate,
                TotalPrice = total,
                Status = effectiveStatus
            };
        }

        public async Task<RentResponseDto?> ApproveRentAsync(Guid libraryAdminId, int rentId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var rent = await _context.Rents
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .FirstOrDefaultAsync(r => r.RentId == rentId && r.ListedBook.ProviderId == libraryId);

            if (rent == null)
                return null;

            if (!string.Equals(rent.Status, "Pending", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException($"Only pending requests can be approved (current status: {rent.Status}).");

            if (rent.ListedBook.Quantity <= 0)
                throw new InvalidOperationException("Cannot approve request: listing is out of stock.");

            rent.Status = "Active";
            rent.ListedBook.Quantity -= 1;
            if (rent.ListedBook.Quantity == 0)
                rent.ListedBook.Status = "Out of Stock";

            await _context.SaveChangesAsync();
            return MapToDto(rent, DateOnly.FromDateTime(DateTime.UtcNow));
        }

        public async Task<RentResponseDto> CreateWalkInRentAsync(Guid libraryAdminId, CreateWalkInRentRequestDto dto)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var listing = await _context.ListedBooks
                .Include(lb => lb.Book)
                .FirstOrDefaultAsync(lb => lb.ListedBookId == dto.ListingId && lb.ProviderId == libraryId);

            if (listing == null)
                throw new KeyNotFoundException("Listing not found in your library.");

            if (!listing.RentCapability || listing.RentPricePerWeek <= 0)
                throw new InvalidOperationException("This listing is not enabled for rentals.");

            if (listing.Status == "Unlisted" || listing.Status == "Paused")
                throw new InvalidOperationException($"Cannot rent a listing with status '{listing.Status}'.");

            var overlappingCount = await _context.Rents.CountAsync(r =>
                r.ListedBookId == dto.ListingId &&
                r.Status == "Active" &&
                r.StartDate <= dto.EndDate &&
                r.EndDate >= dto.StartDate);

            if (listing.Quantity <= 0 || overlappingCount >= listing.Quantity)
                throw new InvalidOperationException("No copies available for the selected date range.");

            var email = dto.BorrowerEmail.Trim();
            var client = await _context.Clients
                .Include(c => c.ClientNavigation)
                .FirstOrDefaultAsync(c => c.ClientNavigation.Email == email);

            if (client == null)
            {
                var existingUser = await _userManager.FindByEmailAsync(email);
                if (existingUser != null)
                    throw new InvalidOperationException("This email belongs to a non-reader account.");

                var nameParts = dto.BorrowerName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
                var newUser = new User
                {
                    Id = Guid.NewGuid(),
                    UserName = email,
                    Email = email,
                    Fname = nameParts[0],
                    Lname = nameParts.Length > 1 ? nameParts[1] : string.Empty,
                    AccountStatus = "Active",
                    RegistrationDate = DateTime.UtcNow
                };

                var createResult = await _userManager.CreateAsync(newUser);
                if (!createResult.Succeeded)
                    throw new InvalidOperationException(string.Join(" | ", createResult.Errors.Select(e => e.Description)));

                client = new Client
                {
                    ClientId = newUser.Id,
                    ClientNavigation = newUser,
                    Provider = new Provider { Type = "Client" }
                };

                _context.Clients.Add(client);
            }

            var days = Math.Max(1, dto.EndDate.DayNumber - dto.StartDate.DayNumber);
            var weeks = Math.Max(1, (int)Math.Ceiling(days / 7.0));
            var totalPrice = listing.RentPricePerWeek * weeks;

            var rent = new Rent
            {
                ListedBookId = listing.ListedBookId,
                ClientId = client.ClientId,
                StartDate = dto.StartDate,
                EndDate = dto.EndDate,
                WeeklyPrice = listing.RentPricePerWeek,
                TotalPrice = totalPrice,
                Status = "Active",
                PaymentMethod = dto.PaymentMethod
            };

            listing.Quantity -= 1;
            if (listing.Quantity == 0)
                listing.Status = "Out of Stock";

            _context.Rents.Add(rent);
            await _context.SaveChangesAsync();

            rent.ListedBook = listing;
            rent.Client = client;

            return MapToDto(rent, DateOnly.FromDateTime(DateTime.UtcNow));
        }

        public async Task<RentalsOverviewResponseDto> GetAllRentalsAsync(Guid libraryAdminId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);
            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            var rawRentals = await _context.Rents
                .AsNoTracking()
                .Where(r => r.ListedBook.ProviderId == libraryId)
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .OrderByDescending(r => r.RentId)
                .ToListAsync();

            var mapped = rawRentals.Select(r => MapToDto(r, today)).ToList();

            return new RentalsOverviewResponseDto
            {
                OverdueCount = mapped.Count(r => r.Status == "Overdue"),
                Rentals = mapped
            };
        }

        public async Task<RentResponseDto?> MarkReturnedAsync(Guid libraryAdminId, int rentId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var rent = await _context.Rents
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .FirstOrDefaultAsync(r => r.RentId == rentId && r.ListedBook.ProviderId == libraryId);

            if (rent == null)
                return null;

            if (!string.Equals(rent.Status, "Active", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException($"Only active or overdue rentals can be marked as returned (current status: {rent.Status}).");

            rent.Status = "Returned";
            rent.ListedBook.Quantity += 1;

            if (rent.ListedBook.Status == "Out of Stock" && rent.ListedBook.Quantity > 0)
                rent.ListedBook.Status = "Active";

            await _context.SaveChangesAsync();
            return MapToDto(rent, DateOnly.FromDateTime(DateTime.UtcNow));
        }

        public async Task<RentResponseDto?> RejectRentAsync(Guid libraryAdminId, int rentId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var rent = await _context.Rents
                .Include(r => r.ListedBook)
                    .ThenInclude(lb => lb.Book)
                .Include(r => r.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .FirstOrDefaultAsync(r => r.RentId == rentId && r.ListedBook.ProviderId == libraryId);

            if (rent == null)
                return null;

            if (!string.Equals(rent.Status, "Pending", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException($"Only pending requests can be rejected (current status: {rent.Status}).");

            rent.Status = "Rejected";
            await _context.SaveChangesAsync();

            return MapToDto(rent, DateOnly.FromDateTime(DateTime.UtcNow));
        }
    }
}
