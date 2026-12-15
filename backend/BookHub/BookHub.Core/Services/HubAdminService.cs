using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using BookHub.Core.Interfaces;
using BookHub.Core.DTOs.Hub_Admin;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace BookHub.Services
{
    public class HubAdminService : IHubAdminService
    {
        private readonly IHubAdminRepository _hubAdminRepository;
        private readonly UserManager<User> _userManager;

        public HubAdminService(
    IHubAdminRepository hubAdminRepository,
    UserManager<User> userManager)
        {
            _hubAdminRepository = hubAdminRepository;
            _userManager = userManager;
        }

        // =========================
        // 1. Hub Profile
        // =========================

        public async Task<List<AttachedHubDTO>> GetAttachedHubsAsync(Guid userId)
        {
            return await _hubAdminRepository.GetAttachedHubsAsync(userId);
        }

        public async Task<HubProfileDTO> GetHubProfileAsync(int hubId, Guid userId)
        {
            return await _hubAdminRepository.GetHubProfileAsync(hubId, userId);
        }

        public async Task UpdateHubProfileAsync(
            int hubId,
            Guid userId,
            UpdateHubProfileDTO request)
        {
            await _hubAdminRepository.UpdateHubProfileAsync(
                hubId, userId, request);
        }
        // =========================
        // 2. Room Management
        // =========================

        public async Task<List<HubRoomDTO>> GetHubRoomsAsync(int hubId, Guid userId)
        {
            return await _hubAdminRepository.GetHubRoomsAsync(hubId, userId);
        }

        public async Task AddRoomAsync(int hubId, Guid userId, AddRoomDTO request)
        {
            await _hubAdminRepository.AddRoomAsync(hubId, userId, request);
        }

        public async Task UpdateRoomAsync(
            int hubId,
            Guid userId,
            string roomName,
            UpdateRoomDTO request)
        {
            await _hubAdminRepository.UpdateRoomAsync(
                hubId, userId, roomName, request);
        }

        public async Task DeleteRoomAsync(int hubId, Guid userId, string roomName)
        {
            await _hubAdminRepository.DeleteRoomAsync(hubId, userId, roomName);
        }
        // =========================
        // 3. Hobby Categories
        // =========================

        public async Task<List<HobbyCategoryDTO>> GetAllCategoriesAsync()
        {
            return await _hubAdminRepository.GetAllCategoriesAsync();
        }

        public async Task<List<HobbyCategoryDTO>> GetHubCategoriesAsync(
            int hubId,
            Guid userId)
        {
            return await _hubAdminRepository.GetHubCategoriesAsync(hubId, userId);
        }

        public async Task AttachCategoryAsync(
            int hubId,
            Guid userId,
            int categoryId)
        {
            await _hubAdminRepository.AttachCategoryAsync(
                hubId, userId, categoryId);
        }

        public async Task DetachCategoryAsync(
            int hubId,
            Guid userId,
            int categoryId)
        {
            await _hubAdminRepository.DetachCategoryAsync(
                hubId, userId, categoryId);
        }

        public async Task<int> CreateCategoryAsync(CreateCategoryDTO request)
        {
            return await _hubAdminRepository.CreateCategoryAsync(request);
        }

        // =========================
        // 4. Equipment Inventory
        // =========================

        public async Task<List<EquipmentNameDTO>> GetEquipmentNamesAsync()
        {
            return await _hubAdminRepository.GetEquipmentNamesAsync();
        }
        public async Task<List<AvailableEquipmentDTO>> GetAvailableEquipmentsAsync(
            int hubId,
            Guid userId)
        {
            return await _hubAdminRepository.GetAvailableEquipmentsAsync(
                hubId, userId);
        }

        public async Task<int> AddEquipmentAsync(
            int hubId,
            Guid userId,
            AddEquipmentDTO request)
        {
            return await _hubAdminRepository.AddEquipmentAsync(
                hubId, userId, request);
        }

        public async Task UpdateEquipmentAsync(
            int availableEquipmentId,
            Guid userId,
            UpdateEquipmentDTO request)
        {
            await _hubAdminRepository.UpdateEquipmentAsync(
                availableEquipmentId, userId, request);
        }

        public async Task DeleteEquipmentAsync(
            int availableEquipmentId,
            Guid userId)
        {
            await _hubAdminRepository.DeleteEquipmentAsync(
                availableEquipmentId, userId);
        }

        // =========================
        // 5. Booking Listings / Schedules
        // =========================

        public async Task<List<HubListingDTO>> GetHubListingsAsync(
            int hubId,
            Guid userId)
        {
            return await _hubAdminRepository.GetHubListingsAsync(hubId, userId);
        }

        public async Task UpdateListingAsync(
            int listingId,
            Guid userId,
            UpdateListingDTO request)
        {
            await _hubAdminRepository.UpdateListingAsync(
                listingId, userId, request);
        }

        public async Task CloseListingAsync(int listingId, Guid userId)
        {
            await _hubAdminRepository.CloseListingAsync(listingId, userId);
        }

        public async Task OpenListingAsync(int listingId, Guid userId)
        {
            await _hubAdminRepository.OpenListingAsync(listingId, userId);
        }

        public async Task<int> AddSlotAsync(
            int hubId,
            Guid userId,
            AddSlotDTO request)
        {
            return await _hubAdminRepository.AddSlotAsync(
                hubId, userId, request);
        }

        // =========================
        // 6. Reservations
        // =========================

        public async Task<List<HubReservationDTO>> GetHubReservationsAsync(
            int hubId,
            Guid userId,
            ReservationFilterDTO filter)
        {
            return await _hubAdminRepository.GetHubReservationsAsync(
                hubId, userId, filter);
        }

        public async Task<HubReservationDetailsDTO> GetReservationDetailsAsync(
            int bookingId,
            Guid userId)
        {
            return await _hubAdminRepository.GetReservationDetailsAsync(
                bookingId, userId);
        }

        public async Task CancelReservationAsync(int bookingId, Guid userId)
        {
            await _hubAdminRepository.CancelReservationAsync(bookingId, userId);
        }

        public async Task UpdateAdministratorDetailsAsync(
    Guid userId,
    UpdateAdministratorDetailsDTO request)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());

            if (user == null)
                throw new Exception("Administrator account not found.");

            user.Fname = request.Fname;
            user.Lname = request.Lname;
            user.PhoneNumber = request.PhoneNumber;
            user.Street = request.Street;
            user.City = request.City;
            user.Email = request.Email;
            user.UserName = request.UserName;

            var result = await _userManager.UpdateAsync(user);

            if (!result.Succeeded)
            {
                var errors = string.Join(
                    ", ",
                    result.Errors.Select(e => e.Description));

                throw new Exception(errors);
            }
        }

        public async Task ChangePasswordAsync(
    Guid userId,
    ChangePasswordDTO request)
        {
            if (request.NewPassword != request.ConfirmNewPassword)
                throw new Exception("New password and confirmation do not match.");

            var user = await _userManager.FindByIdAsync(userId.ToString());

            if (user == null)
                throw new Exception("Administrator account not found.");

            var result = await _userManager.ChangePasswordAsync(
                user,
                request.CurrentPassword,
                request.NewPassword);

            if (!result.Succeeded)
            {
                var errors = string.Join(
                    ", ",
                    result.Errors.Select(e => e.Description));

                throw new Exception(errors);
            }
        }

        public async Task<HobbyHubOverviewDTO> GetHobbyHubOverviewAsync(
    int hubId,
    Guid userId)
        {
            return await _hubAdminRepository.GetHobbyHubOverviewAsync(
                hubId,
                userId);
        }
    }
}
