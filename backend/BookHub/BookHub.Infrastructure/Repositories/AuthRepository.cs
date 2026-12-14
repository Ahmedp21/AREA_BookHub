using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Auth;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class AuthRepository : IAuthRepository
    {
        private readonly BookHubDbContext _context;

        public AuthRepository(BookHubDbContext context)
        {
            _context = context;
        }
        async Task IAuthRepository.AddUserRoleProfileAsync(Guid userId, string normalizedRole, RegisterRequestDto dto)
        {

            if (normalizedRole == "Client")
            {
                _context.Clients.Add(new Client
                {
                    ClientId = userId,
                    Provider = new Provider
                    {
                        Type = "Client"
                    }
                });
            }
            else if (normalizedRole == "HubAdmin")
            {
                var hub = new Hub
                {
                    HubName = dto.VenueName!.Trim(),
                    Phone = dto.Phone?.Trim(),
                    OpeningHours = dto.OpeningHours!.Trim(),
                    HubAdminId = userId,
                    HubAdmin = new HubAdministrator
                    {
                        HubAdminId = userId
                    },
                    HubLocations = new List<HubLocation>
                    {
                        new HubLocation
                        {
                            Location = dto.Address!.Trim()
                        }
                    }
                };

                if (!string.IsNullOrWhiteSpace(dto.VenueType) &&
                    dto.VenueType.Trim().ToLower() == "reading space")
                {
                    hub.ReadingSpaceHub = new ReadingSpaceHub();
                }
                else
                {
                    hub.HobbyHub = new HobbyHub();
                }

                _context.Hubs.Add(hub);
            }
            else if (normalizedRole == "LibraryAdmin")
            {
                _context.Libraries.Add(new Library
                {
                    LibraryAdminId = userId,
                    Name = dto.VenueName!.Trim(),
                    Phone = dto.Phone!.Trim(),
                    OpeningHours = dto.OpeningHours!.Trim(),
                    LibraryNavigation = new Provider
                    {
                        Type = "Library"
                    },
                    LibraryAdmin = new LibraryAdministrator
                    {
                        LibraryAdminId = userId
                    },
                    LibraryLocations = new List<LibraryLocation>
                    {
                        new LibraryLocation
                        {
                            LibraryLocation1 = dto.Address!.Trim()
                        }
                    }
                });
            }

            await _context.SaveChangesAsync();
        }

        async Task<string> IAuthRepository.GetUserRoleAsync(Guid userId)
        {
            if (await _context.Clients.AnyAsync(c => c.ClientId == userId))
                return "Client";

            if (await _context.LibraryAdministrators.AnyAsync(c => c.LibraryAdminId == userId))
                return "LibraryAdmin";

            if (await _context.HubAdministrators.AnyAsync(c => c.HubAdminId == userId))
                return "HubAdmin";

            if (await _context.SystemAdministrators.AnyAsync(c => c.UserId == userId))
                return "SystemAdmin";

            return "Client";
        }
    }
}
