using BookHub.Core.DTOs.Client_settings;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.ServiceContracts
{
    public interface IClientOverviewService
    {
        Task<ClientOverviewResponseDto?> GetClientOverviewAsync(Guid clientId);
    }
}
