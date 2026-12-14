using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;
using BookHub.Core.DTOs.HobbyHub;

namespace BookHub.Core.Domain.RepositoryContracts
{
    /*
    will get hobby categories as tabs to search by 
    will get hobby hubs that have available listings or bookings
    and their available rooms with their available available equipments
    and dates, slots
    also add a reservation

     */

    public interface IHobbyHubRepository
    {
        Task<List<HobbyCategoryNameDTO>> GetAllHobbyCategoryAsync();

        Task<List<HobbyHubDTO>> GetAvailableHobbyHubsAsync();

        Task<List<HobbyRoomDTO>> GetHubAvailableRoomsAsync(int hubid);

        Task<HobbyHubStatisticsDTO> GetHobbyHubStatistics();


    }
}
