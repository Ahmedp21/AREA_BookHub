using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.DTOs.Library_Admin.Profile;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "SystemAdmin,LibraryAdmin")]
    [Route("api/library-admin/profile")]
    [ApiController]
    public class LibraryProfileController : ControllerBase
    {
        private readonly ILibraryProfileService _profileService;

        public LibraryProfileController(ILibraryProfileService profileService)
        {
            _profileService = profileService;
        }

        // GET: api/library-admin/profile
        [HttpGet]
        [ProducesResponseType(typeof(LibraryProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetProfile()
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var profile = await _profileService.GetProfileAsync(adminId);
                return Ok(profile);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/profile/library
        [HttpPut("library")]
        [ProducesResponseType(typeof(LibraryProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> UpdateLibraryDetails([FromBody] UpdateLibraryDetailsRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _profileService.UpdateLibraryDetailsAsync(adminId, dto);
                return Ok(updated);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/profile/admin
        [HttpPut("admin")]
        [ProducesResponseType(typeof(LibraryProfileResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> UpdateAdminDetails([FromBody] UpdateAdminDetailsRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _profileService.UpdateAdminDetailsAsync(adminId, dto);
                return Ok(updated);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/profile/change-password
        [HttpPut("change-password")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [Authorize(Roles ="LibraryAdmin")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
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
