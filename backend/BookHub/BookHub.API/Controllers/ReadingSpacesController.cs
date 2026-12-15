using BookHub.Core.DTOs.ReadingSpaces;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing.Template;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Route("api/reading-spaces")]
    [ApiController]
    public class ReadingSpacesController : ControllerBase
    {
        private readonly IReadingSpaceService _readingSpaceService;

        public ReadingSpacesController(IReadingSpaceService readingSpaceService)
        {
            _readingSpaceService = readingSpaceService;
        }

        // GET: api/reading-spaces
        [AllowAnonymous]
        [HttpGet]
        [ProducesResponseType(typeof(List<ReadingSpaceResponseDto>) , StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAllReadingSpaces()
        {
            var spaces = await _readingSpaceService.GetAllReadingSpacesAsync();
            return Ok(spaces);
        }

        // GET: api/reading-spaces/listings/{listingsId}/availability
        [AllowAnonymous]
        [HttpGet("listings/{listingId:int}/availability")]
        [ProducesResponseType(typeof(List<BookedSlotDto>) , StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAvailability(int listingId, [FromQuery] DateOnly date)
        {
            var bookedSlots = await _readingSpaceService.GetBookedSlotsAsync(listingId, date);
            return Ok(bookedSlots);
        }

        // POST: api/reading-spaces/book/confirm-Booking
        [Authorize(Roles = "Client")]
        [HttpPost("book/confirm-booking")]
        [ProducesResponseType(typeof(BookingConfirmationDto) , StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> CreateBooking([FromBody] CreateReadingSpaceBookingDto dto)
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if(!Guid.TryParse(userIdClaim , out var clientId))
            {
                return Unauthorized("Invalide or missing user ID in token.");
            }
            try
            {
                var confirmation = await _readingSpaceService.CreateBookingAsync(clientId,dto);
                return Ok(confirmation);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex) when (ex is ArgumentException || ex is InvalidOperationException)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
