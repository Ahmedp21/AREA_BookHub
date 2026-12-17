using BookHub.Core.DTOs.Library_Admin.Profile;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface IReadinSpaceLibraryAdminService
    {
        Task<LibraryProfileResponseDto> GetProfileAsync(Guid libraryAdminId);
        Task<LibraryProfileResponseDto> UpdateLibraryDetailsAsync(Guid libraryAdminId, UpdateLibraryDetailsRequestDto dto);
        Task<LibraryProfileResponseDto> UpdateAdminDetailsAsync(Guid libraryAdminId, UpdateAdminDetailsRequestDto dto);
        Task ChangePasswordAsync(Guid libraryAdminId, ChangePasswordRequestDto dto);

    }
}
