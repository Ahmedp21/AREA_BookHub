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
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetAllReadingSpaces()
        {
            var spaces = await _readingSpaceService.GetAllReadingSpacesAsync();
            return Ok(spaces);
        }

        /// <summary>
        /// This action method return the booked slots,
        /// so we can know the avialable time slots
        /// </summary>
        /// <param name="listingId"></param>
        /// <param name="date"></param>
        /// <returns></returns>
        // GET: api/reading-spaces/listings/5/availability?date=2026-12-10
        [Authorize]
        [HttpGet("listings/{listingId:int}/availability")]
        public async Task<IActionResult> GetAvailability(int listingId, [FromQuery] DateOnly date)
        {
            var bookedSlots = await _readingSpaceService.GetBookedSlotsAsync(listingId, date);
            return Ok(bookedSlots);
        }

        // POST: api/reading-spaces/book/confirm-Booking
        [Authorize]
        [HttpPost("book/confirm-booking")]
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
