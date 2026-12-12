using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.Domain.Entities;
using BookHub.Infrastructure.Persistence;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

namespace BookHub.Infrastructure.Repositories
{
    public class AuthRepository : IAuthRepository
    {
        private readonly BookHubDbContext _context;

        public AuthRepository(BookHubDbContext context)
        {
            _context = context;
        }
        async Task IAuthRepository.AddUserRoleProfileAsync(Guid userId, string normalizedRole)
        {
            switch(normalizedRole)
            {
                case "Client":
                    _context.Clients.Add(new Client 
                    { 
                        ClientId = userId,
                        Provider = new Provider
                        {
                            Type = "Client"
                        }
                    });
                    break;
                case "HubAdmin":
                    _context.HubAdministrators.Add(new HubAdministrator { HubAdminId = userId });
                    break;
                case "LibraryAdmin":
                    _context.LibraryAdministrators.Add(new LibraryAdministrator { LibraryAdminId = userId });
                    break;
                default:
                    throw new ArgumentException("Unsupported user role.");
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
