using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Auth;
using BookHub.Core.ServiceContracts;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System;
using System.CodeDom.Compiler;
using System.Collections.Generic;
using System.Data;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class AuthService : IAuthServic
    {
        private readonly UserManager<User> _userManager;
        private readonly IAuthRepository _authRepository;
        private readonly IConfiguration _configuration;

        public AuthService(
            UserManager<User> userManager,
            IAuthRepository authRepository,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _authRepository = authRepository;
            _configuration = configuration;
        }
        public async Task<AuthResponseDto> LoginAsync(LoginRequestDto dto)
        {
            var user = await _userManager.FindByEmailAsync(dto.Email);
            if (user == null || !await _userManager.CheckPasswordAsync(user, dto.Password))
                throw new UnauthorizedAccessException("Invalid email or password.");

            if (!string.Equals(user.AccountStatus, "Active", StringComparison.OrdinalIgnoreCase))
                throw new UnauthorizedAccessException("This account is currently inactive.");

            if (await _userManager.IsLockedOutAsync(user))
                throw new UnauthorizedAccessException("This account is currently suspended.");

            var role = await _authRepository.GetUserRoleAsync(user.Id);
            return MapToDto(user, role);
        }

        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto)
        {
            var normalizedRole = NormalizeUserType(dto.UserType);
            var isAdmin = normalizedRole != "Client";

            if (isAdmin)
            {
                var hasValidLocation = dto.Locations != null &&
                                       dto.Locations.Any(l => !string.IsNullOrWhiteSpace(l));

                if (string.IsNullOrWhiteSpace(dto.Phone) ||
                    string.IsNullOrWhiteSpace(dto.VenueName) ||
                    !hasValidLocation ||
                    string.IsNullOrWhiteSpace(dto.OpeningHours) ||
                    string.IsNullOrWhiteSpace(dto.VerificationNotes))
                {
                    throw new InvalidOperationException("Phone, venue name, at least one location, opening hours, and verification notes are required for administrators.");
                }

                if (normalizedRole == "HubAdmin" && string.IsNullOrWhiteSpace(dto.VenueType))
                    throw new InvalidOperationException("Venue type is required for hub administrators.");
            }

            var existingUser = await _userManager.FindByEmailAsync(dto.Email);
            if (existingUser != null)
                throw new InvalidOperationException("An account with this email already exists.");

            var nameParts = dto.FullName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
            var fname = nameParts[0];
            var lname = nameParts.Length > 1 ? nameParts[1] : string.Empty;

            var user = new User
            {
                Id = Guid.NewGuid(),
                UserName = dto.Email,
                Email = dto.Email,  
                PhoneNumber = dto.Phone,
                Fname = fname,
                Lname = lname,
                Street = dto.Street,
                City = dto.City,
                AccountStatus = "Active",
                RegistrationDate = DateTime.UtcNow
            };

            var result = await _userManager.CreateAsync(user, dto.Password);
            if (!result.Succeeded)
            {
                var errors = string.Join(" | ", result.Errors.Select(e => e.Description));
                throw new ArgumentException(errors);
            }

            try
            {
                await _authRepository.AddUserRoleProfileAsync(user.Id, normalizedRole, dto);
            }
            catch
            {
                _authRepository.ClearTracker(); 
                await _userManager.DeleteAsync(user);
                throw;
            }

            return MapToDto(user, normalizedRole);
        }

        private AuthResponseDto MapToDto(User user, string normalizedRole)
        {
            var fullName = $"{user.Fname} {user.Lname}".Trim();
            var expiresAt = DateTime.UtcNow.AddDays(
                double.Parse(_configuration["Jwt:DurationInDays"] ?? "7"));

            var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Name, fullName),
            new(ClaimTypes.Role, normalizedRole)
        };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: expiresAt,
                signingCredentials: creds
            );

            return new AuthResponseDto
            {
                UserId = user.Id,
                FullName = fullName,
                Email = user.Email ?? string.Empty,
                UserType = normalizedRole,
                Token = new JwtSecurityTokenHandler().WriteToken(token),
                ExpiresAt = expiresAt
            };
        }

        private static string NormalizeUserType(string userType)
        {
            return userType.Trim().ToLowerInvariant() switch
            {
                "client" => "Client",
                "library admin" or "libraryadmin" => "LibraryAdmin",
                "hub admin" or "hubadmin" => "HubAdmin",
                _ => throw new ArgumentException("Invalid user type. Allowed values: Client, Library Admin, Hub Admin.")
            };
        }

        public async Task<AuthResponseDto> ImpersonateAsync(Guid targetAdminId, string systemAdminId)
        {
            var targetUser = await _userManager.FindByIdAsync(targetAdminId.ToString())
                ?? throw new KeyNotFoundException("Target admin not found.");

            var targetRole = await _authRepository.GetUserRoleAsync(targetUser.Id);

            if (targetRole == "Client")
                throw new InvalidOperationException("Cannot impersonate a client account.");

            var fullName = $"{targetUser.Fname} {targetUser.Lname}".Trim();
            var expiresAt = DateTime.UtcNow.AddHours(2);

            var claims = new List<Claim>
    {
        new(ClaimTypes.NameIdentifier, targetUser.Id.ToString()),
        new(ClaimTypes.Email, targetUser.Email ?? string.Empty),
        new(ClaimTypes.Name, fullName),
        new(ClaimTypes.Role, targetRole),
        new("ImpersonatedBy", systemAdminId)
    };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: expiresAt,
                signingCredentials: creds
            );

            return new AuthResponseDto
            {
                UserId = targetUser.Id,
                FullName = fullName,
                Email = targetUser.Email ?? string.Empty,
                UserType = targetRole,
                Token = new JwtSecurityTokenHandler().WriteToken(token),
                ExpiresAt = expiresAt
            };
        }


    }
}
