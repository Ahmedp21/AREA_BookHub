using BookHub.Core.DTOs.Books;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace BookHub.API.Controllers
{
    [AllowAnonymous]
    [Route("api/books")]
    [ApiController]
    public class BooksController : ControllerBase
    {
        private readonly IBookService _bookService;

        public BooksController(IBookService bookService)
        {
            _bookService = bookService;
        }


        // GET : api/books
        [HttpGet]
        [ProducesResponseType(typeof(List<BookResponseDto>) , StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetAllBooks(
            )
        {
            var books = await _bookService.GetAllBookAsync();
            if(books == null)
            {
                return NotFound(new { message = "There are not exist any Books in the store" });
            }

            return Ok(books);
        }

        // GET : api/books/{id}
        [HttpGet("{id:int}")]
        [ProducesResponseType(typeof(BookResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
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
