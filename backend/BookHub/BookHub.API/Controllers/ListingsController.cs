using BookHub.Core.DTOs.Library_Admin.Listings;
using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "LibraryAdmin,SystemAdmin")]
    [Route("api/library-admin/listings")]
    [ApiController]
    public class ListingsController : ControllerBase
    {
        private readonly IListingService _listingService;

        public ListingsController(IListingService listingService)
        {
            _listingService = listingService;
        }

        // GET: api/library-admin/listings
        [HttpGet]
        [ProducesResponseType(typeof(List<ListingResponseDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var listings = await _listingService.GetAllListingsAsync(adminId);
                return Ok(listings);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/listings
        [HttpPut]
        [ProducesResponseType(typeof(ListingResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Update([FromBody] UpdateListingRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _listingService.UpdateListingAsync(adminId, dto);
                if (updated == null)
                    return NotFound(new { message = "Listing not found in your library." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        private Guid GetLibraryAdminId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var adminId))
                throw new UnauthorizedAccessException("Invalid library admin token.");

            return adminId;
        }
    }
}
