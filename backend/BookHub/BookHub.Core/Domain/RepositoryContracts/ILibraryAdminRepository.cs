using BookHub.Core.DTOs.Library_Admin;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface ILibraryAdminRepository
    {
        Task<LibraryProfileResponseDto> GetLibraryProfileAsync();
    }
}
