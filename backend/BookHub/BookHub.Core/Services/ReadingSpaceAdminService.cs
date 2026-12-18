using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.DTOs.Reading_Space_Admin;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class ReadingSpaceAdminService : IReadingSpaceAdminService
    {
        private readonly IReadingSpaceAdminRepository _repository;
        private readonly UserManager<User> _userManager;

        public ReadingSpaceAdminService(
            IReadingSpaceAdminRepository repository,
            UserManager<User> userManager)
        {
            _repository = repository;
            _userManager = userManager;
        }

        public async Task<ReadingSpaceAdminProfileResponseDto> GetProfileAsync(Guid readingSpaceAdminId)
        {
            return await _repository.GetProfileAsync(readingSpaceAdminId);
        }

        public async Task<ReadingSpaceAdminProfileResponseDto> UpdateReadingSpaceDetailsAsync(
            Guid readingSpaceAdminId,
            UpdateReadingSpaceDetailsRequestDto dto)
        {
            return await _repository.UpdateReadingSpaceDetailsAsync(readingSpaceAdminId, dto);
        }

        public async Task<ReadingSpaceAdminProfileResponseDto> UpdateAdminDetailsAsync(
            Guid readingSpaceAdminId,
            UpdateAdminDetailsRequestDto dto)
        {
            return await _repository.UpdateAdminDetailsAsync(readingSpaceAdminId, dto);
        }

        public async Task ChangePasswordAsync(Guid readingSpaceAdminId, ChangePasswordRequestDto dto)
        {
            var user = await _userManager.FindByIdAsync(readingSpaceAdminId.ToString())
                ?? throw new KeyNotFoundException("Administrator account not found.");

            var result = await _userManager.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
            if (!result.Succeeded)
                throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));
        }


        // reading space settings

        public async Task<ReadingSpaceSettingsResponseDto> GetSettingsAsync(Guid readingSpaceAdminId)
        {
            return await _repository.GetSettingsAsync(readingSpaceAdminId);
        }

        public async Task<ReadingSpaceSettingsResponseDto> UpdateSettingsAsync(
            Guid readingSpaceAdminId,
            UpdateReadingSpaceSettingsRequestDto dto)
        {
            return await _repository.UpdateSettingsAsync(readingSpaceAdminId, dto);
        }


        // overview 

        public async Task<ReadingSpaceOverviewResponseDto> GetOverviewAsync(Guid readingSpaceAdminId)
        {
            return await _repository.GetOverviewAsync(readingSpaceAdminId);
        }

        // reservations

        public async Task<List<ReadingSpaceReservationResponseDto>> GetReservationsAsync(
    Guid readingSpaceAdminId)
        {
            return await _repository.GetReservationsAsync(readingSpaceAdminId);
        }

        public async Task<ReadingSpaceReservationResponseDto> CancelReservationAsync(
            Guid readingSpaceAdminId,
            int bookingId)
        {
            return await _repository.CancelReservationAsync(readingSpaceAdminId, bookingId);
        }

        // Booking Schedule
        public async Task<ReadingSpaceSlotResponseDto> AddReadingSpaceSlotAsync(
    Guid readingSpaceAdminId,
    AddReadingSpaceSlotRequestDTO dto)
        {
            return await _repository.AddReadingSpaceSlotAsync(
                readingSpaceAdminId, dto);
        }


        public async Task<List<ReadingSpaceSlotResponseDto>> GetReadingSpaceSlotsAsync(
            Guid readingSpaceAdminId)
        {
            return await _repository.GetReadingSpaceSlotsAsync(
                readingSpaceAdminId);
        }


        public async Task<ReadingSpaceSlotResponseDto> UpdateReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            int listingId,
            UpdateReadingSpaceSlotRequestDto dto)
        {
            return await _repository.UpdateReadingSpaceSlotAsync(
                readingSpaceAdminId, listingId, dto);
        }


        public async Task<bool> CloseReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            int listingId)
        {
            return await _repository.CloseReadingSpaceSlotAsync(
                readingSpaceAdminId, listingId);
        }


        public async Task<bool> OpenReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            int listingId)
        {
            return await _repository.OpenReadingSpaceSlotAsync(
                readingSpaceAdminId, listingId);
        }
    }
}
