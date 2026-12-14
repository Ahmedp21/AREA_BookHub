using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class LibraryProfileRepository : ILibraryProfileRepository
    {
        private readonly BookHubDbContext _context;

        public LibraryProfileRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<LibraryProfileResponseDto> GetProfileAsync(Guid libraryAdminId)
        {
            var library = await _context.Libraries
                .Include(l => l.LibraryLocations)
                .FirstOrDefaultAsync(l => l.LibraryAdminId == libraryAdminId);

            if (library == null)
                throw new KeyNotFoundException
                    ("Library not found for this administrator.");

            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == libraryAdminId);

            if (user == null)
                throw new KeyNotFoundException
                    ("Administrator account not found.");

            var locations =  library.LibraryLocations.Select(ll => ll.LibraryLocation1).ToList();

            return new LibraryProfileResponseDto
            {
                LibraryId = library.LibraryId,
                LibraryName = library.Name,
                LibraryPhone = library.Phone,
                OpeningHours = library.OpeningHours,
                LibraryLocations = locations,

                AdminId = user.Id,
                FullName = $"{user.Fname} {user.Lname}".Trim(),
                Phone = user.PhoneNumber?? null,
                Address = user.Street,
                City = user.City,
                Email = user.Email ?? string.Empty,
                Username = user.UserName ?? string.Empty,
                RegistrationDate = user.RegistrationDate,
                AccountStatus = user.AccountStatus
            };
        }

        public async Task<LibraryProfileResponseDto> UpdateAdminDetailsAsync(Guid libraryAdminId, UpdateAdminDetailsRequestDto dto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == libraryAdminId);

            if (user == null)
                throw new KeyNotFoundException("Adminstrator account not found.");

            var nameparts = dto.FullName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
            user.Fname = nameparts[0];
            user.Lname = nameparts.Length > 1 ? nameparts[1] : string.Empty;
            user.PhoneNumber = dto.Phone?.Trim();
            user.Street = dto.Address?.Trim();
            user.City = dto.City?.Trim();

            await _context.SaveChangesAsync();
            return await GetProfileAsync(libraryAdminId);
        }

        public async Task<LibraryProfileResponseDto> UpdateLibraryDetailsAsync(Guid libraryAdminId, UpdateLibraryDetailsRequestDto dto)
        {
            var library = await _context.Libraries
                .Include(l => l.LibraryLocations)
                .FirstOrDefaultAsync(l => l.LibraryAdminId == libraryAdminId);

            if (library == null)
                throw new KeyNotFoundException
                    ("Library not found for this administrator.");

            library.Name = dto.LibraryName.Trim();
            library.Phone = dto.Phone?.Trim();
            library.OpeningHours = dto.OpeningHours?.Trim();

            var incomingLocations = dto.LibraryLocations
                .Where(loc => !string.IsNullOrWhiteSpace(loc))
                .Select(loc => loc.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (!incomingLocations.Any())
                throw new InvalidOperationException("At least one valid library location is required.");

            var toRemove = library.LibraryLocations
                .Where(existing => !incomingLocations.Contains(existing.LibraryLocation1, StringComparer.OrdinalIgnoreCase))
                .ToList();

            foreach (var item in toRemove)
            {
                _context.LibraryLocations.Remove(item);
            }

            var existingNames = library.LibraryLocations
                .Select(e => e.LibraryLocation1)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            foreach (var loc in incomingLocations.Where(loc => !existingNames.Contains(loc)))
            {
                library.LibraryLocations.Add(new LibraryLocation
                {
                    LibraryId = library.LibraryId,
                    LibraryLocation1 = loc
                });
            }

            await _context.SaveChangesAsync();
            return await GetProfileAsync(libraryAdminId);
        }
    }
}
