using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.DTOs.HobbyHub;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IHobbyBookingRepository
    {
        Task<int> ReserveRoomAsync(RoomBookingRequestDTO request);
        Task<List<EquipmentBookingDTO>> GetAvailableEqipmentsAsync(int hub_id);
        Task<AvailableRoomSlotsResponseDTO> GetAvailableRoomSlotsAsync(AvailableRoomSlotsRequestDTO request);
    }
}
