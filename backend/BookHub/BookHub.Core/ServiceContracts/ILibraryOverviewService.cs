using BookHub.Core.DTOs.Library_Admin.OverView;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface ILibraryOverviewService
    {
        Task<LibraryOverviewResponseDto?> GetLibraryOverviewAsync(Guid userId, bool isSystemAdmin, int? libraryId = null);
    }
}
