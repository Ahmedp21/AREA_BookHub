using BookHub.Core.DTOs.System_Admin;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "SystemAdmin")]
    [Route("api/system-admin/profile")]
    [ApiController]
    public class SystemAdminProfileController : ControllerBase
    {
        private readonly ISystemAdminProfileService _profileService;

        public SystemAdminProfileController(ISystemAdminProfileService profileService)
        {
            _profileService = profileService;
        }

        private Guid GetAdminId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var adminId))
                throw new UnauthorizedAccessException("Invalid system admin token.");

            return adminId;
        }

        // GET: api/system-admin/profile
        [HttpGet]
        [ProducesResponseType(typeof(SystemAdminProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetProfile()
        {
            var adminId = GetAdminId();
            var profile = await _profileService.GetProfileAsync(adminId);
            if (profile == null)
                return NotFound(new { message = "Profile not found." });

            return Ok(profile);
        }

        // PUT: api/system-admin/profile
        [HttpPut]
        [ProducesResponseType(typeof(SystemAdminProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateSystemAdminProfileDto dto)
        {
            try
            {
                var adminId = GetAdminId();
                var updated = await _profileService.UpdateProfileAsync(adminId, dto);
                if (updated == null)
                    return NotFound(new { message = "Profile not found." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/system-admin/profile/password
        [HttpPut("password")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> ChangePassword([FromBody] ChangeSystemAdminPasswordDto dto)
        {
            try
            {
                var adminId = GetAdminId();
                await _profileService.ChangePasswordAsync(adminId, dto);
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
    }
}
