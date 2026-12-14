using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "SystemAdmin")]
    [Route("api/system-admin/clients")]
    public class SystemAdminClientsController : ControllerBase
    {
        private readonly ISystemAdminClientService _clientService;

        public SystemAdminClientsController(ISystemAdminClientService clientService)
        {
            _clientService = clientService;
        }

        // GET: api/system-admin/clients
        [HttpGet]
        public async Task<IActionResult> GetAllClients()
        {
            var clients = await _clientService.GetAllClientsAsync();
            return Ok(clients);
        }

        // PUT: api/system-admin/clients/{clientId}/toggle-status
        [HttpPut("{clientId:guid}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(Guid clientId)
        {
            var updatedClient = await _clientService.ToggleClientStatusAsync(clientId);
            if (updatedClient == null)
                return NotFound(new { message = "Client not found." });

            return Ok(updatedClient);
        }

        // DELETE: api/system-admin/clients/{clientId}
        [HttpDelete("{clientId:guid}")]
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
