using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Hub_Admin
{
    public class HobbyCategoryDTO // description
    {
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;

        public string? Description { get; set; }
    }

    public class CreateCategoryDTO // description
    {
        public string CategoryName { get; set; } = string.Empty;
        public string? Description { get; set; }
    }
}
