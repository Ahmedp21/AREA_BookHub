using System.Security.Claims;
using BookHub.Core.DTOs.Hub_Admin;
using BookHub.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "HubAdmin,SystemAdmin")]
    [Route("api/[controller]")]
    [ApiController]
    public class HubAdminController : ControllerBase
    {
        private readonly IHubAdminService _hubAdminService;

        public HubAdminController(IHubAdminService hubAdminService)
        {
            _hubAdminService = hubAdminService;
        }

        private Guid GetUserId()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrEmpty(userId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            return Guid.Parse(userId);
        }

        private Guid ResolveTargetAdminId(Guid? requestedAdminId)
        {
            var currentUserId = GetUserId();

            if (User.IsInRole("SystemAdmin") && requestedAdminId.HasValue)
                return requestedAdminId.Value;

            return currentUserId;
        }

        // =========================
        // 1. Hub Profile
        // =========================

        [HttpGet("attached-hubs")]
        [ProducesResponseType(typeof(List<AttachedHubDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetAttachedHubs([FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetAttachedHubsAsync(userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{hubId}/profile")]
        [ProducesResponseType(typeof(HubProfileDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetHubProfile(int hubId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetHubProfileAsync(hubId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{hubId}/profile")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateHubProfile(
            int hubId,
            [FromBody] UpdateHubProfileDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.UpdateHubProfileAsync(hubId, userId, request);

                return Ok(new { message = "Hub profile updated successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // =========================
        // 2. Room Management
        // =========================

        [HttpGet("{hubId}/rooms")]
        [ProducesResponseType(typeof(List<HubRoomDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetHubRooms(int hubId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetHubRoomsAsync(hubId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("{hubId}/rooms")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> AddRoom(
            int hubId,
            [FromBody] AddRoomDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.AddRoomAsync(hubId, userId, request);

                return Ok(new { message = "Room added successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{hubId}/rooms/{roomName}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateRoom(
            int hubId,
            string roomName,
            [FromBody] UpdateRoomDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.UpdateRoomAsync(hubId, userId, roomName, request);

                return Ok(new { message = "Room updated successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{hubId}/rooms/{roomName}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> DeleteRoom(
            int hubId,
            string roomName,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.DeleteRoomAsync(hubId, userId, roomName);

                return Ok(new { message = "Room deleted successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // =========================
        // 3. Hobby Categories
        // =========================

        [HttpGet("categories")]
        [ProducesResponseType(typeof(List<HobbyCategoryDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetAllCategories()
        {
            try
            {
                var result = await _hubAdminService.GetAllCategoriesAsync();

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{hubId}/categories")]
        [ProducesResponseType(typeof(List<HobbyCategoryDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> GetHubCategories(int hubId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetHubCategoriesAsync(hubId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("{hubId}/categories/{categoryId}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> AttachCategory(
            int hubId,
            int categoryId,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.AttachCategoryAsync(hubId, userId, categoryId);

                return Ok(new { message = "Category attached successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{hubId}/categories/{categoryId}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> DetachCategory(
            int hubId,
            int categoryId,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.DetachCategoryAsync(hubId, userId, categoryId);

                return Ok(new { message = "Category detached successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("categories")]
        [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryDTO request)
        {
            try
            {
                var categoryId = await _hubAdminService.CreateCategoryAsync(request);

                return Ok(new
                {
                    message = "Category created successfully.",
                    categoryId
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // =========================
        // 4. Equipment Inventory
        // =========================

        [HttpGet("equipment-names")]
        public async Task<IActionResult> GetEquipmentNames()
        {
            try
            {
                var result = await _hubAdminService.GetEquipmentNamesAsync();
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{hubId}/equipments")]
        [ProducesResponseType(typeof(List<AvailableEquipmentDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> GetAvailableEquipments(int hubId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetAvailableEquipmentsAsync(hubId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("{hubId}/equipments")]
        [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> AddEquipment(
            int hubId,
            [FromBody] AddEquipmentDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var availableEquipmentId = await _hubAdminService.AddEquipmentAsync(hubId, userId, request);

                return Ok(new
                {
                    message = "Equipment added successfully.",
                    availableEquipmentId
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("equipments/{availableEquipmentId}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> UpdateEquipment(
            int availableEquipmentId,
            [FromBody] UpdateEquipmentDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.UpdateEquipmentAsync(availableEquipmentId, userId, request);

                return Ok(new { message = "Equipment updated successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("equipments/{availableEquipmentId}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> DeleteEquipment(
            int availableEquipmentId,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.DeleteEquipmentAsync(availableEquipmentId, userId);

                return Ok(new { message = "Equipment deleted successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // =========================
        // 5. Booking Listings / Schedules
        // =========================

        [HttpGet("{hubId}/listings")]
        [ProducesResponseType(typeof(List<HubListingDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> GetHubListings(int hubId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetHubListingsAsync(hubId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("listings/{listingId}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> UpdateListing(
            int listingId,
            [FromBody] UpdateListingDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.UpdateListingAsync(listingId, userId, request);

                return Ok(new { message = "Listing updated successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("listings/{listingId}/close")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> CloseListing(int listingId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.CloseListingAsync(listingId, userId);

                return Ok(new { message = "Listing closed successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("listings/{listingId}/open")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> OpenListing(int listingId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.OpenListingAsync(listingId, userId);

                return Ok(new { message = "Listing opened successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("{hubId}/slots")]
        [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
        public async Task<IActionResult> AddSlot(
            int hubId,
            [FromBody] AddSlotDTO request,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var listingId = await _hubAdminService.AddSlotAsync(hubId, userId, request);

                return Ok(new
                {
                    message = "Slot added successfully.",
                    listingId
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // =========================
        // 6. Reservations
        // =========================

        [HttpGet("{hubId}/reservations")]
        [ProducesResponseType(typeof(List<HubReservationDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> GetHubReservations(
            int hubId,
            [FromQuery] ReservationFilterDTO filter,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetHubReservationsAsync(hubId, userId, filter);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("reservations/{bookingId}")]
        [ProducesResponseType(typeof(HubReservationDetailsDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> GetReservationDetails(
            int bookingId,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetReservationDetailsAsync(bookingId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("reservations/{bookingId}/cancel")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> CancelReservation(
            int bookingId,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                await _hubAdminService.CancelReservationAsync(bookingId, userId);

                return Ok(new { message = "Reservation cancelled successfully." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // =========================
        // 7. Administrator Account Management
        // =========================

        [HttpPut("administrator-details")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> UpdateAdministratorDetails(
            [FromBody] UpdateAdministratorDetailsDTO request)
        {
            try
            {
                var userId = GetUserId();

                await _hubAdminService.UpdateAdministratorDetailsAsync(userId, request);

                return Ok(new
                {
                    message = "Administrator details updated successfully."
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("change-password")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordDTO request)
        {
            try
            {
                var userId = GetUserId();

                await _hubAdminService.ChangePasswordAsync(userId, request);

                return Ok(new
                {
                    message = "Password changed successfully."
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{hubId}/overview")]
        [ProducesResponseType(typeof(HobbyHubOverviewDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> GetHobbyHubOverview(int hubId, [FromQuery] Guid? adminId = null)
        {
            try
            {
                var userId = ResolveTargetAdminId(adminId);

                var result = await _hubAdminService.GetHobbyHubOverviewAsync(hubId, userId);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
