using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class SoftCopyAccessDto
    {
        public int RentId { get; set; }
        public string BookTitle { get; set; } = string.Empty;
        public string SoftCopyUrl { get; set; } = string.Empty;
        public DateOnly ExpiresOn { get; set; }
    }
}
