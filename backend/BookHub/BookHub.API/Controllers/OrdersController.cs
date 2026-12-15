using BookHub.Core.DTOs.Library_Admin.Listings;
using BookHub.Core.DTOs.Library_Admin.Order_Transaction;
using BookHub.Core.ServiceContracts;
using BookHub.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles ="LibraryAdmin,SystemAdmin")]
    [Route("api/library-admin/orders")]
    [ApiController]
    public class OrdersController : ControllerBase
    {
        private readonly IOrderService _orderServic;

        public OrdersController(IOrderService orderServic)
        {
            _orderServic = orderServic;
        }

        private Guid GetLibraryAdminId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst("sub")?.Value;

            if (string.IsNullOrEmpty(claim) || !Guid.TryParse(claim, out var adminId))
                throw new UnauthorizedAccessException("Invalid library admin token.");

            return adminId;
        }

        // GET: api/library-admin/orders
        [HttpGet]
        [ProducesResponseType(typeof(List<OrderResponseDto>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var orders = await _orderServic.GetAllOrdersAsync(adminId);
                return Ok(orders);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // GET: api/library-admin/orders/{orderId}
        [HttpGet("{orderId:int}")]
        [ProducesResponseType(typeof(OrderResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetById(int orderId)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var order = await _orderServic.GetOrderByIdAsync(adminId, orderId);
                if (order == null)
                    return NotFound(new { message = "Order not found in your library." });

                return Ok(order);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/orders/{orderId}/cancel
        [HttpPut("{orderId:int}/cancel")]
        [ProducesResponseType(typeof(OrderResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> CancelOrder(int orderId)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var cancelled = await _orderServic.CancelOrderAsync(adminId, orderId);
                if (cancelled == null)
                    return NotFound(new { message = "Order not found in your library." });

                return Ok(cancelled);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
