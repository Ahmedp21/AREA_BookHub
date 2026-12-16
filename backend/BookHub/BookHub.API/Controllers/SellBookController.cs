using BookHub.Core.DTOs.Hub_Admin;
using BookHub.Core.DTOs.SellBook;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "Client")]
    [Route("api/sell-book")]
    [ApiController]
    public class SellBookController : Controller
    {
        private readonly ISellBookService _SellBookService;

        public SellBookController(ISellBookService SellBookService)
        {
            _SellBookService = SellBookService;
        }

        [HttpGet("list")]
        [ProducesResponseType(typeof(List<BookCatalogDTO>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetBookCatalogsAsync()
        {
            var result = await _SellBookService.GetBookCatalogsAsync();
            return Ok(result);
        }

        [HttpPost("published")]
        [ProducesResponseType(typeof(int), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> SellBookAsync(
             [FromBody] SellBookRequestDTO request)
        {
            try
            {
                var result = await _SellBookService.SellBookAsync(request);
                return StatusCode(201, new
                {
                    Message = "Book listed successfully.",
                    ListedBookId = result
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { Message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    Message = "An unexpected error occurred."
                });
            }
        }
    }
}
