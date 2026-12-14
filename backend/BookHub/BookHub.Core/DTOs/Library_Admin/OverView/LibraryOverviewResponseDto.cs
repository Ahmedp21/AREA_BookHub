using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Library_Admin.OverView
{
    public class LibraryOverviewResponseDto
    {
        public int LibraryId { get; set; }
        public string LibraryName { get; set; } = string.Empty;

        // Top 8 KPI Cards
        public int TotalTitles { get; set; }
        public int PhysicalCopies { get; set; }
        public int ActiveListingsCount { get; set; }
        public int DigitalBooksCount { get; set; }
        public int ActiveRentalsCount { get; set; }
        public int PendingBorrowsCount { get; set; }
        public int OverdueReturnsCount { get; set; }
        public int OrdersThisMonthCount { get; set; }
        public decimal Revenue { get; set; }

        // 6-Month Charts
        public List<MonthlyMetricDto> MonthlyRentals { get; set; } = new();
        public List<MonthlyMetricDto> MonthlyOrders { get; set; } = new();

        // Bottom Panels
        public List<LibraryStockAlertDto> StockAlerts { get; set; } = new();
        public List<LibraryRecentActivityDto> RecentActivities { get; set; } = new();
    }
}
