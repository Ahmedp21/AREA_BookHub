using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Categories;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class CategoryService : ICategoryService
    {
        private readonly ICategoryRepository _categoryRepository;

        public CategoryService(ICategoryRepository categoryRepository)
        {
            _categoryRepository = categoryRepository;
        }

        public async Task<List<CategoryResponseDto>> GetAllCategoriesAsync()
        {
            return await _categoryRepository.GetAllCategoriesAsync();
        }

        public async Task<CategoryResponseDto> CreateCategoryAsync(CreateCategoryRequestDto dto)
        {
            if (await _categoryRepository.CategoryNameExistsAsync(dto.CategoryName))
                throw new InvalidOperationException($"Category {dto.CategoryName} already exits.");

            return await _categoryRepository.CreateCategoryAsync(dto);
        }

        public async Task<bool> DeleteCategoryAsync(int categoryId)
        {
            return await _categoryRepository.DeleteCategoryAsync(categoryId);
        }

        public async Task<CategoryResponseDto?> UpdateCategoryAsync(UpdateCategoryRequestDto dto)
        {
            if (await _categoryRepository.CategoryNameExistsAsync(dto.CategoryName))
                throw new InvalidOperationException($"Category {dto.CategoryName} already exits.");

            return await _categoryRepository.UpdateCategoryAsync(dto);
        }
    }
}
