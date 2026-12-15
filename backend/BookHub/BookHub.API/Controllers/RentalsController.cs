using BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals;
using BookHub.Core.DTOs.Library_Admin.Order_Transaction;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "LibraryAdmin,SystemAdmin")]
    [Route("api/library-admin/rentals")]
    [ApiController]
    public class RentalsController : ControllerBase
    {
        private readonly IRentService _rentService;

        public RentalsController(IRentService rentService)
        {
            _rentService = rentService;
        }

        private Guid GetLibraryAdminId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var adminId))
                throw new UnauthorizedAccessException("Invalid library admin token.");

            return adminId;
        }

        // GET: api/library-admin/rentals
        [HttpGet]
        [ProducesResponseType(typeof(RentalsOverviewResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var result = await _rentService.GetAllRentalsAsync(adminId);
                return Ok(result);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // POST: api/library-admin/rentals/walk-in (+ New Walk-in Rent)
        [HttpPost("walk-in")]
        [ProducesResponseType(typeof(RentResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CreateWalkIn([FromBody] CreateWalkInRentRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var created = await _rentService.CreateWalkInRentAsync(adminId, dto);
                return Ok(created);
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

        // PUT: api/library-admin/rentals/{rentId}/approve
        [HttpPut("{rentId:int}/approve")]
        [ProducesResponseType(typeof(RentResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Approve(int rentId)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _rentService.ApproveRentAsync(adminId, rentId);
                if (updated == null)
                    return NotFound(new { message = "Rental record not found in your library." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/rentals/{rentId}/reject
        [HttpPut("{rentId:int}/reject")]
        [ProducesResponseType(typeof(RentResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Reject(int rentId)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _rentService.RejectRentAsync(adminId, rentId);
                if (updated == null)
                    return NotFound(new { message = "Rental record not found in your library." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/rentals/{rentId}/return (Mark Returned)
        [HttpPut("{rentId:int}/return")]
        [ProducesResponseType(typeof(RentResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> MarkReturned(int rentId)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _rentService.MarkReturnedAsync(adminId, rentId);
                if (updated == null)
                    return NotFound(new { message = "Rental record not found in your library." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
