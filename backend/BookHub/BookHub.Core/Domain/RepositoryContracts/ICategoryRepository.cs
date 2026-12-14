using BookHub.Core.DTOs.Library_Admin.Categories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface ICategoryRepository
    {
        Task<List<CategoryResponseDto>> GetAllCategoriesAsync();
        Task<CategoryResponseDto> CreateCategoryAsync(CreateCategoryRequestDto dto);
        Task<CategoryResponseDto?> UpdateCategoryAsync(UpdateCategoryRequestDto dto);
        Task<bool> DeleteCategoryAsync(int categoryId);
        Task<bool> CategoryNameExistsAsync(string categoryName);
    }
}
