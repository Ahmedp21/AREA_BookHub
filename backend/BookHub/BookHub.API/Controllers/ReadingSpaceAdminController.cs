using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.DTOs.Reading_Space_Admin;
using BookHub.Core.ServiceContracts;
using BookHub.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "HubAdmin,SystemAdmin")]
    [Route("api/[controller]")]
    [ApiController]
    public class ReadingSpaceAdminController : ControllerBase
    {
        private readonly IReadingSpaceAdminService _service;

        public ReadingSpaceAdminController(IReadingSpaceAdminService service)
        {
            _service = service;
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
            return (User.IsInRole("SystemAdmin") && requestedAdminId.HasValue)
                ? requestedAdminId.Value
                : currentUserId;
        }

        [HttpGet("profile")]
        [ProducesResponseType(typeof(ReadingSpaceAdminProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetProfile([FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.GetProfileAsync(targetAdminId);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("hub-profile")]
        [ProducesResponseType(typeof(ReadingSpaceAdminProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> UpdateReadingSpaceDetails(
            [FromBody] UpdateReadingSpaceDetailsRequestDto dto,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.UpdateReadingSpaceDetailsAsync(targetAdminId, dto);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("administrator-details")]
        [ProducesResponseType(typeof(ReadingSpaceAdminProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> UpdateAdminDetails(
            [FromBody] UpdateAdminDetailsRequestDto dto)
        {
            try
            {
                var userId = GetUserId();
                var result = await _service.UpdateAdminDetailsAsync(userId, dto);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("change-password")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordRequestDto dto)
        {
            try
            {
                var userId = GetUserId();
                await _service.ChangePasswordAsync(userId, dto);
                return Ok(new { message = "Password changed successfully." });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // reading space settings 

        [HttpGet("reading-space-settings")]
        [ProducesResponseType(typeof(ReadingSpaceSettingsResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetSettings([FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.GetSettingsAsync(targetAdminId);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPut("reading-space-settings/update")]
        [ProducesResponseType(typeof(ReadingSpaceSettingsResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]

        public async Task<IActionResult> UpdateSettings(
        [FromBody] UpdateReadingSpaceSettingsRequestDto dto,
        [FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.UpdateSettingsAsync(targetAdminId, dto);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "An unexpected error occurred while updating reading space settings."
                });
            }
        }


        // overview 

        [HttpGet("overview")]
        [ProducesResponseType(typeof(ReadingSpaceOverviewResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetOverview([FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.GetOverviewAsync(targetAdminId);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // reservations

        [HttpGet("reservations")]
        [ProducesResponseType(typeof(List<ReadingSpaceReservationResponseDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetReservations([FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.GetReservationsAsync(targetAdminId);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPatch("reservations/{bookingId:int}/cancel")]
        [ProducesResponseType(typeof(ReadingSpaceReservationResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CancelReservation(
            [FromRoute] int bookingId,
            [FromQuery] Guid? adminId = null)
        {
            try
            {
                var targetAdminId = ResolveTargetAdminId(adminId);
                var result = await _service.CancelReservationAsync(targetAdminId, bookingId);
                return Ok(new { message = "Reservation cancelled successfully.", data = result });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }
        // Booking Schedules
        [HttpPost("slots")]
        public async Task<IActionResult> AddReadingSpaceSlot(
    [FromBody] AddReadingSpaceSlotRequestDTO dto)
        {
            try
            {
                var adminId = GetUserId();

                var result = await _service
                    .AddReadingSpaceSlotAsync(adminId, dto);

                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("slots")]
        public async Task<IActionResult> GetReadingSpaceSlots()
        {
            try
            {
                var adminId = GetUserId();

                var result = await _service
                    .GetReadingSpaceSlotsAsync(adminId);

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("slots/{listingId}")]
        public async Task<IActionResult> UpdateReadingSpaceSlot(
    int listingId,
    [FromBody] UpdateReadingSpaceSlotRequestDto dto)
        {
            try
            {
                var adminId = GetUserId();

                var result = await _service
                    .UpdateReadingSpaceSlotAsync(adminId, listingId, dto);

                return Ok(result);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("slots/{listingId}/close")]
        public async Task<IActionResult> CloseReadingSpaceSlot(int listingId)
        {
            try
            {
                var adminId = GetUserId();

                var result = await _service
                    .CloseReadingSpaceSlotAsync(adminId, listingId);

                if (!result)
                    return NotFound(new { message = "Listing not found." });

                return Ok(new { message = "Listing closed successfully." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("slots/{listingId}/open")]
        public async Task<IActionResult> OpenReadingSpaceSlot(int listingId)
        {
            try
            {
                var adminId = GetUserId();

                var result = await _service
                    .OpenReadingSpaceSlotAsync(adminId, listingId);

                if (!result)
                    return NotFound(new { message = "Listing not found." });

                return Ok(new { message = "Listing opened successfully." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
