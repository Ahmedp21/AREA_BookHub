using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.ServiceContracts;
using BookHub.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class HobbyHubController : Controller
    {
        private readonly IHobbyHubService _HobbyHubService;

        public HobbyHubController(IHobbyHubService HobbyHubService)
        {
            _HobbyHubService = HobbyHubService;
        }

        [HttpGet]
        [ProducesResponseType(typeof(HobbyHubPageDTO), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetHobbyHubs()
        {
            var result = await _HobbyHubService.GetHobbyHubPageAsync();

            return Ok(result);
        }

        [HttpGet("{hubId}/rooms")]
        [ProducesResponseType(typeof(List<HobbyRoomDTO>), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetHubRooms(int hubId)
        {
            var result = await _HobbyHubService.GetHubAvailableRoomsAsync(hubId);

            return Ok(result);
        }

        [HttpPost("rooms/available-slots")]
        [ProducesResponseType(typeof(AvailableRoomSlotsResponseDTO), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetAvailableRoomSlots(
        AvailableRoomSlotsRequestDTO request)
        {
            var result = await _HobbyHubService.GetAvailableRoomSlotsAsync(request);

            return Ok(result);
        }

        [HttpPost("rooms/reserve")]
        [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
        [Authorize(Roles = "Client")]
        public async Task<IActionResult> ReserveRoom(
        [FromBody] RoomBookingRequestDTO request)
        {
            try
            {
                var bookingId = await _HobbyHubService.ReserveRoomAsync(request);

                return StatusCode(201, new
                {
                    Message = "Reservation made successfully.",
                    BookingId = bookingId
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { Message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { Message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { Message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred."
                });
            }

        }
    }
}
