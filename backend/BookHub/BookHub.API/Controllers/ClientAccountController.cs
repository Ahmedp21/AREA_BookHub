using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.DTOs.SellBook;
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
        [HttpPut("my-listing/{listedBookId}")]
        public async Task<IActionResult> UpdateListedBook(
    int listedBookId,
    [FromBody] SellBookRequestDTO request)
        {
            try
            {
                await _clientService.UpdateListedBookAsync(
                    listedBookId, request);

                return Ok(new
                {
                    Message = "Listing updated successfully."
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new
                {
                    Message = ex.Message
                });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new
                {
                    Message = ex.Message
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred."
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
    }
}
