using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;


namespace BookHub.Infrastructure.Repositories
{
    public class HobbyHubRepository: IHobbyHubRepository
    {
        private readonly BookHubDbContext _context;

        public HobbyHubRepository(BookHubDbContext context)
        {
            _context = context;
        }

        public async Task<List<HobbyCategoryNameDTO>> GetAllHobbyCategoryAsync()
        {
            var query = await _context.Database
                .SqlQuery<HobbyCategoryNameDTO>($@"select name as CategoryName from hobby_category")
                .ToListAsync();

            return query;
        }
        public async Task<List<HobbyHubDTO>> GetAvailableHobbyHubsAsync()
        {
            var hubs = await _context.Database
                .SqlQuery<HobbyHubBasicDTO>(
                $@"
                SELECT 
                    hh.Hub_ID as HubId, 
                    hh.Hub_Name as HubName, 
                    hh.phone as Phone,
                    hh.Opening_Hours as OpeningHours, 
                    RoomsCount as AvailableRoomsCount,
                    EquipmentCount as AvailableEquipmentCount 
                FROM  Hub hh 
                JOIN (select bl2.hub_Id, count(*) as RoomsCount
                from Booking_Listed bl2 where Available_Places > 0 and isClosed = 0
                group by
                bl2.hub_Id) as x on hh.hub_Id = x.hub_Id
                JOIN (select ae.hub_Id, count(*) as EquipmentCount 
                from Available_Equipment ae
                where quantity > 0
                group by
                ae.hub_Id) as y on y.hub_Id = hh.hub_Id
                "
                )
                .ToListAsync();

            var categories = await _context.HobbyHubs
            .SelectMany(h => h.Categories,
                (h, c) => new
                {
                    h.HubId,
                    CategoryName = c.Name
                })
            .ToListAsync();

            var locations = await _context.HubLocations
            .Select(l => new
            {
                l.HubId,
                l.Location
            })
            .ToListAsync();

            var result = hubs.Select(hub => new HobbyHubDTO
            {
                HubId = hub.HubId,
                HubName = hub.HubName,
                Phone = hub.Phone,
                OpeningHours = hub.OpeningHours,
                AvailableRoomsCount = hub.AvailableRoomsCount,
                AvailableEquipmentCount = hub.AvailableEquipmentCount,

                HobbyCategories = categories
                .Where(c => c.HubId == hub.HubId)
                .Select(c => c.CategoryName)
                .ToList(),

                Locations = locations
                .Where(l => l.HubId == hub.HubId)
                .Select(l => l.Location)
                .ToList()

            }).ToList();

            return result;
        }
        public async Task<List<HobbyRoomDTO>> GetHubAvailableRoomsAsync(int hubid)
        {
            var query = await _context.Database
                .SqlQuery<HobbyRoomDTO>($@"
                select r.name as RoomName,
                hh.hub_name as HubName,
                r.capacity as Capacity,
                r.price_per_hour as PricePerHour,
                bl.listing_id as ListingId,
                r.hub_id as HubId,
                bl.Available_Places as AvailablePlaces
                from Booking_Listed bl join Room r on bl.Hub_ID = r.Hub_ID and bl.Room_Name = r.Name
                join Hub hh on hh.Hub_ID = r.Hub_ID
                where hh.hub_id = {hubid}
                and bl.isClosed = 0"
                )
                .ToListAsync();

            return query;

        }
        public async Task<HobbyHubStatisticsDTO> GetHobbyHubStatistics()
        {
            var query = await _context.Database
                .SqlQuery<HobbyHubStatisticsDTO>($@" SELECT
                (SELECT COUNT(DISTINCT hh.Hub_ID)
                 FROM Booking_Listed bl
                 JOIN Hobby_Hub hh ON hh.Hub_ID = bl.Hub_ID
                ) AS HobbyHubsCount,

                (SELECT COUNT(*)
                 FROM Booking_Listed
                 WHERE Type = 'Room'
                ) AS StudioRoomsCount,

                (SELECT COUNT(*)
                 FROM Available_Equipment
                ) AS AvailableEquipmentCount").FirstAsync();

            return query;
        }
    }
}
