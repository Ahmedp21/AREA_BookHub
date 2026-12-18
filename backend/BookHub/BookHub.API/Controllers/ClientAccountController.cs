using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.DTOs.SellBook;
using BookHub.Core.DTOs.Transaction;
using BookHub.Core.ServiceContracts;
using BookHub.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "Client")]
    [Route("api/[controller]")]
    [ApiController]
    public class ClientAccountController : Controller
    {
        private readonly IClientAccountService _clientService;

        public ClientAccountController(IClientAccountService clientService)
        {
            _clientService = clientService;
        }

        private Guid GetUserId()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrEmpty(userId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            return Guid.Parse(userId);
        }

        [HttpPatch("hobby-room-bookings/{bookingId}/cancel")]
        [Authorize(Roles = "Client")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> CancelRoomBooking(int bookingId)
        {
            try
            {
                await _clientService.CancelRoomBookingAsync(bookingId);

                return Ok(new
                {
                    Message = "Room booking cancelled successfully."
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { Message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { Message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { Message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred."
                });
            }
        }

        [HttpPut("hobby-room-bookings/{bookingId}")]
        [Authorize(Roles = "Client")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> UpdateRoomBooking(
    int bookingId,
    [FromBody] RoomBookingRequestDTO request)
        {
            try
            {
                await _clientService.UpdateRoomBookingAsync(
                    bookingId, request);

                return Ok(new
                {
                    Message = "Room booking updated successfully."
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { Message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { Message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { Message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred."
                });
            }
        }

        [HttpGet("my-listings")]
        [ProducesResponseType(typeof(ClientMyListingsDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetMyListings(
                                                [FromQuery] string? status,
                                                [FromQuery] string? search)
        {
            try
            {
                var clientId = GetUserId();

                var result = await _clientService.GetMyListingsAsync(
                    clientId,
                    status,
                    search);

                return Ok(result);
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

        [HttpPatch("my-listings/{listedBookId}/status")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]

        public async Task<IActionResult> UpdateListingStatus(
    int listedBookId,
    [FromQuery] string status)
        {
            try
            {
                var clientId = GetUserId();

                var result = await _clientService.UpdateListingStatusAsync(
                    clientId,
                    listedBookId,
                    status);

                if (!result)
                    return NotFound(new { message = "Listing not found." });

                return Ok(new
                {
                    message = $"Listing {status.ToLower()} successfully."
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
        [HttpPut("listed-books/{listedBookId}")]
        [Authorize(Roles = "Client")]
        public async Task<IActionResult> UpdateListedBook(
    int listedBookId,
    [FromBody] EditListedBookDTO request)
        {
            try
            {
                await _clientService.UpdateListedBookAsync(
                    listedBookId,
                    request);

                return Ok(new
                {
                    message = "Listing updated successfully."
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "An error occurred while updating the listing."
                });
            }
        }

        [HttpDelete("my-listings/{listedBookId}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]

        public async Task<IActionResult> DeleteListing(int listedBookId)
        {
            try
            {
                var clientId = GetUserId();

                var result = await _clientService.DeleteListingAsync(
                    clientId,
                    listedBookId);

                if (!result)
                    return NotFound(new { message = "Listing not found." });

                return Ok(new { message = "Listing deleted successfully." });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("my-bookings")]
        [ProducesResponseType(typeof(AllClientBookingDTO),StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]

        public async Task<IActionResult> GetClientBookings()
        {
            try
            {
                var clientId = GetUserId();

                var result = await _clientService.GetClientBookingsAsync(clientId);

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("bookings/reading-space/{bookingId:int}/cancel")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CancelBooking([FromRoute] int bookingId)
        {
            try
            {
                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!Guid.TryParse(userIdClaim, out var clientId))
                    return Unauthorized(new { message = "Invalid client token." });

                await _clientService.CancelBookingAsync(clientId, bookingId);
                return Ok(new { message = "Booking cancelled successfully." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }


        [Authorize(Roles = "Client")]
        [HttpPatch("bookings/reading-space/{bookingId:int}/reschedule")]
        [ProducesResponseType(typeof(RescheduleBookingResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> RescheduleReadingSpaceBooking(
    [FromRoute] int bookingId,
    [FromBody] RescheduleBookingRequestDto dto)
        {
            try
            {
                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!Guid.TryParse(userIdClaim, out var clientId))
                    return Unauthorized(new { message = "Invalid client token." });

                var result = await _clientService.RescheduleReadingSpaceBookingAsync(clientId, bookingId, dto);
                return Ok(new { message = "Booking rescheduled successfully.", data = result });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }


        [Authorize(Roles = "Client")]
        [HttpPost("cart/complete-payment")]
        [ProducesResponseType(typeof(CheckoutResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CheckoutCart([FromBody] CheckoutRequestDto dto)
        {
            try
            {
                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!Guid.TryParse(userIdClaim, out var clientId))
                    return Unauthorized(new { message = "Invalid client token." });

                var result = await _clientService.CheckoutCartAsync(clientId, dto);
                return Ok(new { message = "Checkout completed successfully.", data = result });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

    }
}
