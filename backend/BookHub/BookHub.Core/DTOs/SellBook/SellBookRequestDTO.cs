using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BookHub.Core.Domain.Entities;

namespace BookHub.Core.DTOs.SellBook
{
    public class SellBookRequestDTO
    {
        [Required]
        public string BookTitle { get; set; }
        [Required]
        public string BookCategory { get; set; }
        [Required]
        public string AuthorName { get; set; }
        public string Format { get; set; }
        public string Description { get; set; }
        public int SalePrice { get; set; }
        public string Status { get; set; }
        public bool RentCapability { get; set; }

        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }
        public int RentPricePerWeek { get; set; }
        public string? URL { get; set; }

    }
}
