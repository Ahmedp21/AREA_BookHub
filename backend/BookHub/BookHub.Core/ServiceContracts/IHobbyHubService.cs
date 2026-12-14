using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;
using BookHub.Core.DTOs.HobbyHub;

namespace BookHub.Core.ServiceContracts
{
    public interface IHobbyHubService
    {
        Task<List<HobbyCategoryNameDTO>> GetAllHobbyCategoryAsync();

        Task<List<HobbyHubDTO>> GetAvailableHobbyHubsAsync();

        Task<List<HobbyRoomDTO>> GetHubAvailableRoomsAsync(int hubid);

        Task<HobbyHubStatisticsDTO> GetHobbyHubStatistics();

        Task<int> ReserveRoomAsync(RoomBookingRequestDTO request);

        Task<List<EquipmentBookingDTO>> GetAvailableEqipmentsAsync(int hub_id);

        Task<AvailableRoomSlotsResponseDTO> GetAvailableRoomSlotsAsync(AvailableRoomSlotsRequestDTO request);

        Task<HobbyHubPageDTO> GetHobbyHubPageAsync();
    }
}
