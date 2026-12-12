using BookHub.Core.DTOs.Books;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class BooksController : ControllerBase
    {
        private readonly IBookService _bookService;

        public BooksController(IBookService bookService)
        {
            _bookService = bookService;
        }


        [HttpGet]
        public async Task<IActionResult> GetAllBooks(
            [FromQuery] string? search,
            [FromQuery] string? category,
            [FromQuery] string? tab
            )
        {
            var books = await _bookService.GetAllBookAsync(search, category, tab);
            if(books == null)
            {
                return NotFound(new { message = "There are not exist any Books in the store" });
            }

            return Ok(books);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetBookById(int id)
        {
            var book = await _bookService.GetBookByIdAsync(id);

            if(book == null)
            {
                return NotFound(new { message = $"Book with ID {id} was not found" });
            }

            return Ok(book);
        }
    }
}
