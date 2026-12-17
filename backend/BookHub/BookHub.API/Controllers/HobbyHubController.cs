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

        [HttpGet("categories")]
        [ProducesResponseType(typeof(List<HobbyCategoryNameDTO>), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllHobbyCategories()
        {
            try
            {
                var result = await _HobbyHubService.GetAllHobbyCategoryAsync();
                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred while retrieving hobby categories."
                });
            }
        }

        [HttpGet("available")]
        [ProducesResponseType(typeof(List<HobbyHubDTO>), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetAvailableHobbyHubs()
        {
            try
            {
                var result = await _HobbyHubService.GetAvailableHobbyHubsAsync();
                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred while retrieving available hobby hubs."
                });
            }
        }

        [HttpGet("statistics")]
        [ProducesResponseType(typeof(HobbyHubStatisticsDTO), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetHobbyHubStatistics()
        {
            try
            {
                var result = await _HobbyHubService.GetHobbyHubStatistics();
                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred while retrieving hobby hub statistics."
                });
            }
        }

        [HttpGet("{hub_id}/equipments")]
        [ProducesResponseType(typeof(List<EquipmentBookingDTO>), StatusCodes.Status200OK)]
        [AllowAnonymous]
        public async Task<IActionResult> GetAvailableEquipments(int hub_id)
        {
            try
            {
                var result = await _HobbyHubService.GetAvailableEqipmentsAsync(hub_id);
                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred while retrieving available equipment."
                });
            }
        }

        [HttpGet]
        [ProducesResponseType(typeof(HobbyHubPageDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        [AllowAnonymous]
        public async Task<IActionResult> GetHobbyHubs()
        {
            try
            {
                var result = await _HobbyHubService.GetHobbyHubPageAsync();

                return Ok(result);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = ex.Message });
            }
        }

        [HttpGet("{hubId}/rooms")]
        [ProducesResponseType(typeof(List<HobbyRoomDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        [AllowAnonymous]
        public async Task<IActionResult> GetHubRooms(int hubId)
        {
            try
            {
                var result = await _HobbyHubService.GetHubAvailableRoomsAsync(hubId);

                return Ok(result);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = ex.Message });
            }
        }

        [HttpPost("rooms/available-slots")]
        [ProducesResponseType(typeof(AvailableRoomSlotsResponseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [AllowAnonymous]
        public async Task<IActionResult> GetAvailableRoomSlots(
    AvailableRoomSlotsRequestDTO request)
        {
            try
            {
                var result = await _HobbyHubService.GetAvailableRoomSlotsAsync(request);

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
                return StatusCode(500, new { message = ex.Message });
            }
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
