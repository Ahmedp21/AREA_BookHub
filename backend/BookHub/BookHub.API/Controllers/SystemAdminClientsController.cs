using BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals;
using BookHub.Core.DTOs.System_Admin;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "SystemAdmin")]
    [Route("api/system-admin/clients")]
    [ApiController]
    public class SystemAdminClientsController : ControllerBase
    {
        private readonly ISystemAdminClientService _clientService;

        public SystemAdminClientsController(ISystemAdminClientService clientService)
        {
            _clientService = clientService;
        }

        // GET: api/system-admin/clients
        [HttpGet]
        [ProducesResponseType(typeof(List<ClientSummaryDto>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAllClients()
        {
            var clients = await _clientService.GetAllClientsAsync();
            return Ok(clients);
        }

        // PUT: api/system-admin/clients/{clientId}/toggle-status
        [HttpPut("{clientId:guid}/toggle-status")]
        [ProducesResponseType(typeof(ClientSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ToggleStatus(Guid clientId)
        {
            var updatedClient = await _clientService.ToggleClientStatusAsync(clientId);
            if (updatedClient == null)
                return NotFound(new { message = "Client not found." });

            return Ok(updatedClient);
        }

        // DELETE: api/system-admin/clients/{clientId}
        [HttpDelete("{clientId:guid}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> DeleteClient(Guid clientId)
        {
            try
            {
                var deleted = await _clientService.DeleteClientAsync(clientId);
                if (!deleted)
                    return NotFound(new { message = "Client not found." });

                return Ok(new { message = "Client deleted permanently." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Cannot delete client because they have linked records (orders, rentals, or bookings).", details = ex.Message });
            }
        }
    }
}
