using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.OverView;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class LibraryOverviewService : ILibraryOverviewService
    {
        private readonly ILibraryOverviewRepository _overviewRepository;

        public LibraryOverviewService(ILibraryOverviewRepository overviewRepository)
        {
            _overviewRepository = overviewRepository;
        }

        public async Task<LibraryOverviewResponseDto?> GetLibraryOverviewAsync(Guid userId, bool isSystemAdmin, int? libraryId = null)
        {
            return await _overviewRepository.GetLibraryOverviewAsync(userId, isSystemAdmin, libraryId);
        }
    }
}
