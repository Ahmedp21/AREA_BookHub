using BookHub.Core.DTOs.System_Admin;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "SystemAdmin")]
    [Route("api/system-admin/clients")]
    [ApiController]
    public class SystemAdminController : ControllerBase
    {
        private readonly ISystemAdminService _systemAdminService;
        public SystemAdminController(ISystemAdminService systemAdminService)
        {
            _systemAdminService = systemAdminService;
        }

        [HttpGet("dashboard")]
        [ProducesResponseType(typeof(SystemAdminDashboardDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> GetDashboard()
        {
            try
            {
                var result = await _systemAdminService.GetDashboardAsync();
                return Ok(result);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    message = "An error occurred while retrieving the dashboard.",
                    details = ex.Message
                });
            }
        }

        [HttpGet("library-admins")]
        [ProducesResponseType(typeof(List<SystemAdminAccountDTO>) , StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetLibraryAdmins()
        {
            try
            {
                var result = await _systemAdminService.GetLibraryAdminsAsync();
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("hobby-hub-admins")]
        [ProducesResponseType(typeof(List<SystemAdminAccountDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetHobbyHubAdmins()
        {
            try
            {
                var result = await _systemAdminService.GetHobbyHubAdminsAsync();
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("reading-space-admins")]
        [ProducesResponseType(typeof(List<SystemAdminAccountDTO>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetReadingSpaceAdmins()
        {
            try
            {
                var result = await _systemAdminService.GetReadingSpaceAdminsAsync();
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPatch("admins/{adminId}/status")]
        [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]

        public async Task<IActionResult> UpdateAdminStatus(
    Guid adminId,
    [FromQuery] string status)
        {
            try
            {
                var result = await _systemAdminService.UpdateAdminStatusAsync(
                    adminId,
                    status);

                if (!result)
                    return NotFound(new { message = "Admin not found." });

                return Ok(new
                {
                    message = $"Admin account {status.ToLower()} successfully."
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
