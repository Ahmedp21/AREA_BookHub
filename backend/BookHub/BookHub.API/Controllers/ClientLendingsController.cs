using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "Client")]
    [Route("api/client/lendings")]
    [ApiController]
    public class ClientLendingsController : ControllerBase
    {
        private readonly IClientLendingsService _lendingsService;

        public ClientLendingsController(IClientLendingsService lendingsService)
        {
            _lendingsService = lendingsService;
        }

        private Guid GetClientId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var clientId))
                throw new UnauthorizedAccessException("Invalid client token.");

            return clientId;
        }

        // GET: api/client/lendings/rentals
        [HttpGet("rentals")]
        [ProducesResponseType(typeof(List<ClientRentalResponseDto>) , StatusCodes.Status200OK)]
        public async Task<IActionResult> GetRentals()
        {
            var clientId = GetClientId();
            var rentals = await _lendingsService.GetClientRentalsAsync(clientId);
            return Ok(rentals);
        }

        // PUT: api/client/lendings/rentals/{rentId}/renew
        [HttpPut("rentals/{rentId:int}/renew")]
        [ProducesResponseType(typeof(ClientRentalResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> RenewRental(int rentId)
        {
            try
            {
                var clientId = GetClientId();
                var renewed = await _lendingsService.RenewRentalAsync(clientId, rentId);
                if (renewed == null)
                    return NotFound(new { message = "Rental record not found." });

                return Ok(renewed);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/client/lendings/rentals/{rentId}/cancel
        [HttpPut("rentals/{rentId:int}/cancel")]
        [ProducesResponseType(typeof(ClientRentalResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CancelRental(int rentId)
        {
            try
            {
                var clientId = GetClientId();
                var cancelled = await _lendingsService.CancelRentalAsync(clientId, rentId);
                if (cancelled == null)
                    return NotFound(new { message = "Rental record not found." });

                return Ok(cancelled);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // GET: api/client/lendings/rentals/{rentId}/soft-copy
        [HttpGet("rentals/{rentId:int}/soft-copy")]
        [ProducesResponseType(typeof(SoftCopyAccessDto) , StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetSoftCopy(int rentId)
        {
            try
            {
                var clientId = GetClientId();
                var access = await _lendingsService.GetSoftCopyAccessAsync(clientId, rentId);
                if (access == null)
                    return NotFound(new { message = "Rental record not found." });

                return Ok(access);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // GET: api/client/lendings/receipts
        [HttpGet("receipts")]
        [ProducesResponseType(typeof(List<ClientOrderReceiptDto>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetReceipts()
        {
            var clientId = GetClientId();
            var receipts = await _lendingsService.GetClientReceiptsAsync(clientId);
            return Ok(receipts);
        }

        // PUT: api/client/lendings/orders/{orderId}/cancel
        [HttpPut("orders/{orderId:int}/cancel")]
        [ProducesResponseType(typeof(ClientOrderReceiptDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CancelOrder(int orderId)
        {
            try
            {
                var clientId = GetClientId();
                var cancelled = await _lendingsService.CancelOrderAsync(clientId, orderId);
                if (cancelled == null)
                    return NotFound(new { message = "Order not found." });

                return Ok(cancelled);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
