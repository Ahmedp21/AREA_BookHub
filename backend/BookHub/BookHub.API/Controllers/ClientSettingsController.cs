using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "Client")]
    [Route("api/client/settings")]
    [ApiController]
    public class ClientSettingsController : ControllerBase
    {
        private readonly IClientSettingsService _settingsService;

        public ClientSettingsController(IClientSettingsService settingsService)
        {
            _settingsService = settingsService;
        }

        private Guid GetClientId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var clientId))
                throw new UnauthorizedAccessException("Invalid client token.");

            return clientId;
        }

        // GET: api/client/settings/profile
        [HttpGet("profile")]
        [ProducesResponseType(typeof(ClientProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetProfile()
        {
            var clientId = GetClientId();
            var profile = await _settingsService.GetProfileAsync(clientId);
            if (profile == null)
                return NotFound(new { message = "Client profile not found." });

            return Ok(profile);
        }

        // PUT: api/client/settings/profile
        [HttpPut("profile")]
        [ProducesResponseType(typeof(ClientProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateClientProfileDto dto)
        {
            try
            {
                var clientId = GetClientId();
                var updated = await _settingsService.UpdateProfileAsync(clientId, dto);
                if (updated == null)
                    return NotFound(new { message = "Client profile not found." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/client/settings/password
        [HttpPut("password")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> ChangePassword([FromBody] ChangeClientPasswordDto dto)
        {
            try
            {
                var clientId = GetClientId();
                await _settingsService.ChangePasswordAsync(clientId, dto);
                return Ok(new { message = "Password updated successfully." });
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

        // DELETE: api/client/settings/account
        [HttpDelete("account")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]

        public async Task<IActionResult> DeleteAccount()
        {
            try
            {
                var clientId = GetClientId();
                var deleted = await _settingsService.DeleteAccountAsync(clientId);
                if (!deleted)
                    return NotFound(new { message = "Client account not found." });

                return Ok(new { message = "Your account has been permanently deleted." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Cannot delete account while active orders, rentals, or bookings exist.", details = ex.Message });
            }
        }
    }
}
