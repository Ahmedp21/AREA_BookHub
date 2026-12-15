using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class ClientSettingsService: IClientSettingsService
    {
        private readonly IClientSettingsRepository _settingsRepository;

        public ClientSettingsService(IClientSettingsRepository settingsRepository)
        {
            _settingsRepository = settingsRepository;
        }

        public async Task<ClientProfileResponseDto?> GetProfileAsync(Guid clientId)
        {
            return await _settingsRepository.GetProfileAsync(clientId);
        }

        public async Task<ClientProfileResponseDto?> UpdateProfileAsync(Guid clientId, UpdateClientProfileDto dto)
        {
            return await _settingsRepository.UpdateProfileAsync(clientId, dto);
        }

        public async Task ChangePasswordAsync(Guid clientId, ChangeClientPasswordDto dto)
        {
            await _settingsRepository.ChangePasswordAsync(clientId, dto);
        }

        public async Task<bool> DeleteAccountAsync(Guid clientId)
        {
            return await _settingsRepository.DeleteAccountAsync(clientId);
        }
    }
}
