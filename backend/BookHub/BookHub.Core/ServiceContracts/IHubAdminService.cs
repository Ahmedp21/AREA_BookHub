using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using BookHub.Core.DTOs.Hub_Admin;
using BookHub.Core.DTOs.HobbyHub;

namespace BookHub.Core.Interfaces
{
    public interface IHubAdminService
    {
        // =========================
        // 1. Hub Profile
        // =========================

        Task<List<AttachedHubDTO>> GetAttachedHubsAsync(Guid userId);

        Task<HubProfileDTO> GetHubProfileAsync(int hubId, Guid userId);

        Task UpdateHubProfileAsync(
            int hubId,
            Guid userId,
            UpdateHubProfileDTO request);


        // =========================
        // 2. Room Management
        // =========================

        Task<List<HubRoomDTO>> GetHubRoomsAsync(int hubId, Guid userId);

        Task AddRoomAsync(int hubId, Guid userId, AddRoomDTO request);

        Task UpdateRoomAsync(
            int hubId,
            Guid userId,
            string roomName,
            UpdateRoomDTO request);

        Task DeleteRoomAsync(int hubId, Guid userId, string roomName);


        // =========================
        // 3. Hobby Categories
        // =========================

        Task<List<HobbyCategoryDTO>> GetAllCategoriesAsync();

        Task<List<HobbyCategoryDTO>> GetHubCategoriesAsync(
            int hubId,
            Guid userId);

        Task AttachCategoryAsync(int hubId, Guid userId, int categoryId);

        Task DetachCategoryAsync(int hubId, Guid userId, int categoryId);

        Task<int> CreateCategoryAsync(CreateCategoryDTO request);


        // =========================
        // 4. Equipment Inventory
        // =========================

        Task<List<EquipmentNameDTO>> GetEquipmentNamesAsync();
        Task<List<AvailableEquipmentDTO>> GetAvailableEquipmentsAsync(
            int hubId,
            Guid userId);

        Task<int> AddEquipmentAsync(
            int hubId,
            Guid userId,
            AddEquipmentDTO request);

        Task UpdateEquipmentAsync(
            int availableEquipmentId,
            Guid userId,
            UpdateEquipmentDTO request);

        Task DeleteEquipmentAsync(int availableEquipmentId, Guid userId);


        // =========================
        // 5. Booking Listings / Schedules
        // =========================

        Task<List<HubListingDTO>> GetHubListingsAsync(
            int hubId,
            Guid userId);

        Task UpdateListingAsync(
            int listingId,
            Guid userId,
            UpdateListingDTO request);

        Task CloseListingAsync(int listingId, Guid userId);

        Task OpenListingAsync(int listingId, Guid userId);

        Task<int> AddSlotAsync(
            int hubId,
            Guid userId,
            AddSlotDTO request);


        // =========================
        // 6. Reservations
        // =========================

        Task<List<HubReservationDTO>> GetHubReservationsAsync(
            int hubId,
            Guid userId,
            ReservationFilterDTO filter);

        Task<HubReservationDetailsDTO> GetReservationDetailsAsync(
            int bookingId,
            Guid userId);

        Task CancelReservationAsync(int bookingId, Guid userId);

        /////////////////////////////////////////

        Task UpdateAdministratorDetailsAsync(
    Guid userId,
    UpdateAdministratorDetailsDTO request);

        Task ChangePasswordAsync(
            Guid userId,
            ChangePasswordDTO request);

        Task<HobbyHubOverviewDTO> GetHobbyHubOverviewAsync(
    int hubId,
    Guid userId);
    }
}
