using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.DTOs.Auth
{
    public class RegisterRequestDto
    {
        [Required(ErrorMessage = "User type is required.")]
        public string UserType { get; set; } = null!; // Client , Library admin , Hub admin


        [Required(ErrorMessage = "Full name is required.")]
        public string FullName { get; set; } = null!;

        [Required(ErrorMessage ="Email is required.")]
        [EmailAddress(ErrorMessage ="Invalid email format.")]
        public string Email { get; set; } = null!;

        [Required(ErrorMessage ="Password is required.")]
        [MinLength(6 , ErrorMessage ="Password must be at least 6 characters.")]
        public string Password { get; set; } = null!;

        [Required(ErrorMessage ="Confirm password is required.")]
        [Compare(nameof(Password) , ErrorMessage ="Passwords do not match.")]
        public string ConfirmPassword { get; set; } = null!;

        public string Street { get; set; } = null!;
        public string City { get; set; } = null!;
        public string? Phone { get; set; } 
        public string? VenueName { get; set; }
        public List<string>? Locations { get; set; } = new(); public string? OpeningHours { get; set; }
        public string? VenueType { get; set; }
        public string? VerificationNotes { get; set; }

    }
}
