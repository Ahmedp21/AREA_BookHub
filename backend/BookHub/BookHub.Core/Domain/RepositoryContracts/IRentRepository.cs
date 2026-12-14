using BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IRentRepository
    {
        Task<RentalsOverviewResponseDto> GetAllRentalsAsync(Guid libraryAdminId);
        Task<RentResponseDto> CreateWalkInRentAsync(Guid libraryAdminId, CreateWalkInRentRequestDto dto);
        Task<RentResponseDto?> ApproveRentAsync(Guid libraryAdminId, int rentId);
        Task<RentResponseDto?> RejectRentAsync(Guid libraryAdminId, int rentId);
        Task<RentResponseDto?> MarkReturnedAsync(Guid libraryAdminId, int rentId);
    }
}
