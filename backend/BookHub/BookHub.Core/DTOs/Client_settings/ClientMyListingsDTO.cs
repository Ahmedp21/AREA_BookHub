using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Client_settings
{
    public class ClientMyListingsDTO
    {
        public int AvailableListings { get; set; }

        public int CopiesInStock { get; set; }

        public int RentableListings { get; set; }

        public List<ClientListedBookDTO> Listings { get; set; } = new();
    }
}
