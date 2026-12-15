using BookHub.Core.DTOs.Library_Admin.OverView;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "LibraryAdmin,SystemAdmin")]
    [Route("api/library-admin/overview")]
    [ApiController]
    [Produces("application/json")]
    public class LibraryOverviewController : ControllerBase
    {
        private readonly ILibraryOverviewService _overviewService;

        public LibraryOverviewController(ILibraryOverviewService overviewService)
        {
            _overviewService = overviewService;
        }

        private Guid GetUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var userId))
                throw new UnauthorizedAccessException("Invalid user token.");

            return userId;
        }

        [HttpGet]
        [ProducesResponseType(typeof(LibraryOverviewResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetOverview([FromQuery] int? libraryId = null)
        {
            var userId = GetUserId();
            bool isSystemAdmin = User.IsInRole("SystemAdmin");

            var overview = await _overviewService.GetLibraryOverviewAsync(userId, isSystemAdmin, libraryId);
            if (overview == null)
                return NotFound(new { message = "Library not found." });

            return Ok(overview);
        }
    }
}
