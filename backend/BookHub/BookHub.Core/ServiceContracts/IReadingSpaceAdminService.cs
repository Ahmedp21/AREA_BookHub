using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.DTOs.Reading_Space_Admin;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface IReadingSpaceAdminService
    {

        Task<ReadingSpaceAdminProfileResponseDto> GetProfileAsync(Guid readingSpaceAdminId);
        Task<ReadingSpaceAdminProfileResponseDto> UpdateReadingSpaceDetailsAsync(Guid readingSpaceAdminId, UpdateReadingSpaceDetailsRequestDto dto);
        Task<ReadingSpaceAdminProfileResponseDto> UpdateAdminDetailsAsync(Guid readingSpaceAdminId, UpdateAdminDetailsRequestDto dto);
        Task ChangePasswordAsync(Guid readingSpaceAdminId, ChangePasswordRequestDto dto);

        // reading space settings 

        Task<ReadingSpaceSettingsResponseDto> GetSettingsAsync(Guid readingSpaceAdminId);
        Task<ReadingSpaceSettingsResponseDto> UpdateSettingsAsync(Guid readingSpaceAdminId, UpdateReadingSpaceSettingsRequestDto dto);

        // overview 

        Task<ReadingSpaceOverviewResponseDto> GetOverviewAsync(Guid readingSpaceAdminId);


        // reservations

        Task<List<ReadingSpaceReservationResponseDto>> GetReservationsAsync(Guid readingSpaceAdminId);
        Task<ReadingSpaceReservationResponseDto> CancelReservationAsync(Guid readingSpaceAdminId, int bookingId);

        // Booking Schedules

        // Listings / Slots

        Task<ReadingSpaceSlotResponseDto> AddReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            AddReadingSpaceSlotRequestDTO dto);

        Task<List<ReadingSpaceSlotResponseDto>> GetReadingSpaceSlotsAsync(
            Guid readingSpaceAdminId);

        Task<ReadingSpaceSlotResponseDto> UpdateReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            int listingId,
            UpdateReadingSpaceSlotRequestDto dto);

        Task<bool> CloseReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            int listingId);

        Task<bool> OpenReadingSpaceSlotAsync(
            Guid readingSpaceAdminId,
            int listingId);
    }
}
