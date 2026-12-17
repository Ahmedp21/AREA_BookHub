using BookHub.Core.DTOs.Auth;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IAuthRepository
    {
        Task AddUserRoleProfileAsync(Guid userId, String normalizedRole , RegisterRequestDto dto);
        Task<String> GetUserRoleAsync(Guid userId);

        void ClearTracker();

    }
}
