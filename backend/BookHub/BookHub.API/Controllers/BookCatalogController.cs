using BookHub.Core.DTOs.Library_Admin.BookCatalog;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "LibraryAdmin,SystemAdmin")]
    [Route("api/library-admin/catalog")]
    [ApiController]
    public class BookCatalogController : ControllerBase
    {
        private readonly IBookCatalogService _bookCatalogService;

        public BookCatalogController(IBookCatalogService bookCatalogService)
        {
            _bookCatalogService = bookCatalogService;
        }

        // GET: api/library-admin/catalog
        [HttpGet]
        [ProducesResponseType(typeof(List<BookCatalogResponseDto>) , StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAll()
        {
            var adminId = GetLibraryAdminId();
            var books = await _bookCatalogService.GetAllBooksAsync(adminId);
            return Ok(books);
        }

        // POST: api/library-admin/catalog (create Book button inside add book button)
        [HttpPost]
        [ProducesResponseType(typeof(BookCatalogResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Create([FromBody] CreateBookRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var created = await _bookCatalogService.CreateBookAsync(adminId, dto);
                return Ok(created);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // PUT: api/library-admin/catalog/{bookId} (Edit book catalog details)
        [HttpPut("{bookId:int}")]
        [ProducesResponseType(typeof(BookCatalogResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Update([FromBody] UpdateBookRequestDto dto)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var updated = await _bookCatalogService.UpdateBookAsync(adminId, dto);
                if (updated == null)
                    return NotFound(new { message = "Book not found." });

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // DELETE: api/library-admin/catalog/{bookId} (delete this book from just this library)
        [HttpDelete("{bookId:int}")]
        [ProducesResponseType(typeof(BookCatalogResponseDto), StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Delete(int bookId)
        {
            try
            {
                var adminId = GetLibraryAdminId();
                var deleted = await _bookCatalogService.DeleteBookAsync(adminId, bookId);
                if (!deleted)
                    return NotFound(new { message = "Book is not listed in your library." });

                return NoContent();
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
