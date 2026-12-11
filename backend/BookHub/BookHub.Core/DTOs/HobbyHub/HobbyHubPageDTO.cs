using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.HobbyHub
{
    public class HobbyHubPageDTO
    {
        public HobbyHubStatisticsDTO Statistics { get; set; }

        public List<HobbyCategoryDTO> Categories { get; set; }

        public List<HobbyHubDTO> Hubs { get; set; }
    }
}
