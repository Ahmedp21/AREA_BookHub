using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.ServiceContracts;

namespace BookHub.Core.Services
{
    public class HobbyHubService : IHobbyHubService
    {
        private readonly IHobbyBookingRepository _HobbyBookingRepository;
        private readonly IHobbyHubRepository _HobbyHubRepository;

        public HobbyHubService(IHobbyBookingRepository HobbyBookingRepository,
            IHobbyHubRepository HobbyHubRepository)
        {
            _HobbyBookingRepository = HobbyBookingRepository;
            _HobbyHubRepository = HobbyHubRepository;
        }

        public async Task<List<HobbyCategoryNameDTO>> GetAllHobbyCategoryAsync()
        {
            return await _HobbyHubRepository.GetAllHobbyCategoryAsync();
        }

        public async Task<List<HobbyHubDTO>> GetAvailableHobbyHubsAsync()
        {
            return await _HobbyHubRepository.GetAvailableHobbyHubsAsync();
        }

        public async Task<List<HobbyRoomDTO>> GetHubAvailableRoomsAsync(int hubid)
        {
            return await _HobbyHubRepository.GetHubAvailableRoomsAsync(hubid);
        }

        public async Task<HobbyHubStatisticsDTO> GetHobbyHubStatistics()
        {
            return await _HobbyHubRepository.GetHobbyHubStatistics();
        }

        public async Task<int> ReserveRoomAsync(RoomBookingRequestDTO request)
        {
            return await _HobbyBookingRepository.ReserveRoomAsync(request);
        }

       
        public async Task<List<EquipmentBookingDTO>> GetAvailableEqipmentsAsync(int hub_id)
        {
            return await _HobbyBookingRepository.GetAvailableEqipmentsAsync(hub_id);
        }

        public async Task<AvailableRoomSlotsResponseDTO> GetAvailableRoomSlotsAsync(AvailableRoomSlotsRequestDTO request)
        {
            return await _HobbyBookingRepository.GetAvailableRoomSlotsAsync(request);
        }
        public async Task<HobbyHubPageDTO> GetHobbyHubPageAsync()
        {
            var statistics =
                await _HobbyHubRepository.GetHobbyHubStatistics();

            var categories =
                await _HobbyHubRepository.GetAllHobbyCategoryAsync();

            var hubs =
                await _HobbyHubRepository.GetAvailableHobbyHubsAsync();

            return new HobbyHubPageDTO
            {
                Statistics = statistics,
                Categories = categories,
                Hubs = hubs
            };
        }
    }
}
