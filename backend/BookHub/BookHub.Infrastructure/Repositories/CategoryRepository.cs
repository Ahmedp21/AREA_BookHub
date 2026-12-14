using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Categories;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Transactions;

namespace BookHub.Infrastructure.Repositories
{
    public class CategoryRepository : ICategoryRepository
    {
        private readonly BookHubDbContext _context;

        public CategoryRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<List<CategoryResponseDto>> GetAllCategoriesAsync()
        {
            return await _context.BookCategories
                .Select(bc => new CategoryResponseDto
                {
                    CategoryId = bc.CategoryId,
                    CategoryName = bc.CategoryName,
                    Description = bc.Description,
                    BooksCount = bc.Books.Count
                })
                .OrderBy(bc => bc.CategoryName)
                .ToListAsync();
        }

        public async Task<CategoryResponseDto> CreateCategoryAsync(CreateCategoryRequestDto dto)
        {
            var category = new BookCategory
            {
                CategoryName = dto.CategoryName.Trim(),
                Description = dto.Description?.Trim() ?? ""
            };

            _context.BookCategories.Add(category);
            await _context.SaveChangesAsync();

            return new CategoryResponseDto
            {
                CategoryId = category.CategoryId,
                CategoryName = category.CategoryName,
                Description = category.Description,
                BooksCount = 0
            };
        }

        public async Task<bool> DeleteCategoryAsync(int categoryId)
        {
            var category = await _context.BookCategories
                .Include(bc => bc.Books)
                .FirstOrDefaultAsync(bc => bc.CategoryId == categoryId);

            if (category == null)
                return false;

            category.Books.Clear();
            _context.BookCategories.Remove(category);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<CategoryResponseDto?> UpdateCategoryAsync(UpdateCategoryRequestDto dto)
        {
            var category = await _context.BookCategories
                .Include(bc => bc.Books)
                .FirstOrDefaultAsync(bc => bc.CategoryId == dto.CategoryId);

            if (category == null)
                return null;

            category.CategoryName = dto.CategoryName.Trim();
            category.Description = dto.Description?.Trim();

            await _context.SaveChangesAsync();

            return new CategoryResponseDto
            {
                CategoryId = category.CategoryId,
                CategoryName = category.CategoryName,
                Description = category.Description,
                BooksCount = category.Books.Count
            };
        }

        public async Task<bool> CategoryNameExistsAsync(string categoryName)
        {
            return await _context.BookCategories
                .AnyAsync(bc => bc.CategoryName.ToLower() == categoryName.Trim().ToLower());
        }
    }
}
