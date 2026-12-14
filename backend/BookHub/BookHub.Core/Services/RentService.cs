using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Borrowing_Rentals;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class RentService : IRentService
    {
        private readonly IRentRepository _rentRepository;

        public RentService(IRentRepository rentRepository)
        {
            _rentRepository = rentRepository;
        }
        public async Task<RentResponseDto?> ApproveRentAsync(Guid libraryAdminId, int rentId)
        {
            return await _rentRepository.ApproveRentAsync(libraryAdminId, rentId);
        }

        public async Task<RentResponseDto> CreateWalkInRentAsync(Guid libraryAdminId, CreateWalkInRentRequestDto dto)
        {
            if (dto.EndDate <= dto.StartDate)
                throw new InvalidOperationException("End date must be after start date.");

            return await _rentRepository.CreateWalkInRentAsync(libraryAdminId, dto);
        }       

        public async Task<RentalsOverviewResponseDto> GetAllRentalsAsync(Guid libraryAdminId)
        {
            return await _rentRepository.GetAllRentalsAsync(libraryAdminId);
        }

        public async Task<RentResponseDto?> MarkReturnedAsync(Guid libraryAdminId, int rentId)
        {
            return await _rentRepository.MarkReturnedAsync(libraryAdminId, rentId);
        }

        public async Task<RentResponseDto?> RejectRentAsync(Guid libraryAdminId, int rentId)
        {
            return await _rentRepository.RejectRentAsync(libraryAdminId, rentId);
        }
    }
}
