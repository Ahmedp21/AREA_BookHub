using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class LibraryProfileService : ILibraryProfileService
    {
        private readonly ILibraryProfileRepository _profileRepository;
        private readonly UserManager<User> _userManager;

        public LibraryProfileService(
            ILibraryProfileRepository profileRepository,
            UserManager<User> userManager)
        {
            _profileRepository = profileRepository;
            _userManager = userManager;
        }

        public async Task ChangePasswordAsync(Guid libraryAdminId, ChangePasswordRequestDto dto)
        {
            var user = await _userManager.FindByIdAsync(libraryAdminId.ToString());
            if (user == null)
                throw new KeyNotFoundException
                    ("Administrator account not found.");

            var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join(" | ", result.Errors.Select(e => e.Description));
                throw new InvalidOperationException(errors);
            }
        }

        public async Task<LibraryProfileResponseDto> GetProfileAsync(Guid libraryAdminId)
        {
            return await _profileRepository.GetProfileAsync(libraryAdminId);
        }

        public async Task<LibraryProfileResponseDto> UpdateAdminDetailsAsync(Guid libraryAdminId, UpdateAdminDetailsRequestDto dto)
        {
            return await _profileRepository.UpdateAdminDetailsAsync(libraryAdminId, dto);
        }

        public async Task<LibraryProfileResponseDto> UpdateLibraryDetailsAsync(Guid libraryAdminId, UpdateLibraryDetailsRequestDto dto)
        {
            return await _profileRepository.UpdateLibraryDetailsAsync(libraryAdminId, dto);
        }
    }
}
