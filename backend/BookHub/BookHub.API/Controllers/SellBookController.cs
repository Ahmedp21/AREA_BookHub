using BookHub.Core.DTOs.SellBook;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SellBookController : Controller
    {
        private readonly ISellBookService _SellBookService;

        public SellBookController(ISellBookService SellBookService)
        {
            _SellBookService = SellBookService;
        }

        [HttpGet]
        public async Task<IActionResult> GetBookCatalogsAsync()
        {
            var result = await _SellBookService.GetBookCatalogsAsync();
            return Ok(result);
        }

        [HttpPost("published")]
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
