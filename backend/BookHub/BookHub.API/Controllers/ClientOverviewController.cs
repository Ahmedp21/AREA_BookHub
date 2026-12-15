using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "Client")]
    [Route("api/client/overview")]
    [ApiController]
    public class ClientOverviewController : ControllerBase
    {
        private readonly IClientOverviewService _overviewService;

        public ClientOverviewController(IClientOverviewService overviewService)
        {
            _overviewService = overviewService;
        }

        private Guid GetClientId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var clientId))
                throw new UnauthorizedAccessException("Invalid client token.");

            return clientId;
        }

        // GET: api/client/overview
        [HttpGet]
        [ProducesResponseType(typeof(ClientOverviewResponseDto) , StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetOverview()
        {
            var clientId = GetClientId();
            var overview = await _overviewService.GetClientOverviewAsync(clientId);
            if (overview == null)
                return NotFound(new { message = "Client profile not found." });

            return Ok(overview);
        }
    }
}
