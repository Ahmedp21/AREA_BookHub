using BookHub.Core.DTOs.Library_Admin.Categories;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.FileProviders;

namespace BookHub.API.Controllers
{
    [Authorize(Roles = "LibraryAdmin,SystemAdmin")]
    [Route("api/library-admin/[controller]")]
    [ApiController]
    public class CategoriesController : ControllerBase
    {
        private readonly ICategoryService _categoryService;

        public CategoriesController(ICategoryService categoryService)
        {
            _categoryService = categoryService;
        }

        // GET : api/library-admin/categories
        [HttpGet]
        [ProducesResponseType(typeof(List<CategoryResponseDto>) , StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAll()
        {
            var categories = await _categoryService.GetAllCategoriesAsync();
            return Ok(categories);
        }

        // POST : api/library-admin/categories (at new category)
        [HttpPost]
        [ProducesResponseType(typeof(CategoryResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Create([FromBody] CreateCategoryRequestDto dto)
        {
            try
            {
                var created = await _categoryService.CreateCategoryAsync(dto);
                return Ok(created);
            }
            catch(InvalidOperationException ex)
            {
                return BadRequest(new { ErrorMessage = ex.Message });
            }
        }

        // PUT : api/library-admin/categories (at edit category)
        [HttpPut]
        [ProducesResponseType(typeof(CategoryResponseDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> Update([FromBody] UpdateCategoryRequestDto dto)
        {
            try
            {
                var updated = await _categoryService.UpdateCategoryAsync(dto);
                if (updated == null)
                    return NotFound(new { ErrorMessage = "Category not found." });

                return Ok(updated);
            }
            catch(InvalidOperationException ex)
            {
                return BadRequest(new { ErrorMessage = ex.Message });
            }
        }

        // DELETE : api/library-admin/categories/{id}
        [Authorize]
        [HttpDelete("{id:int}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await _categoryService.DeleteCategoryAsync(id);
            if (!deleted)
                return NotFound(new { ErrorMessage = "Category not found." });

            return NoContent(); // 204
        }

    }
}
