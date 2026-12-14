using BookHub.Core.DTOs.Client_settings;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IClientSettingsRepository
    {
        Task<ClientProfileResponseDto?> GetProfileAsync(Guid clientId);
        Task<ClientProfileResponseDto?> UpdateProfileAsync(Guid clientId, UpdateClientProfileDto dto);
        Task ChangePasswordAsync(Guid clientId, ChangeClientPasswordDto dto);
        Task<bool> DeleteAccountAsync(Guid clientId);
    }
}
