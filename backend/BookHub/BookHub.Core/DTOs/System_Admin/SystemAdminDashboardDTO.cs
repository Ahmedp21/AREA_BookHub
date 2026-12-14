using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.System_Admin
{
    public class SystemAdminDashboardDTO
    {
        public int TotalUsers { get; set; }
        public int VerifiedVenues { get; set; }
        public int TotalLibraries { get; set; }
        public int TotalHobbyHubs { get; set; }

        public decimal PlatformRevenue { get; set; }
        public int TotalOrders { get; set; }

        public List<UserGrowthDTO> UserGrowth { get; set; } = new();
        public List<MonthlySalesRevenueDTO> SalesRevenue { get; set; } = new();
    }
}
