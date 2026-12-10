using BookHub.Core.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IBookRepository
    {
        // search for the search engine by (books , authors , category) 
        // category for if the user select specifice category like (fiction , science)
        // mode >>> read online , buy book , borrow & reserve
        Task<List<Book>> GetAllBooksAsync(string? search = null,
            string? category = null,
            string? tab = null);

        Task<Book?> GetBookByIdAsync(int bookId);
    }
}
