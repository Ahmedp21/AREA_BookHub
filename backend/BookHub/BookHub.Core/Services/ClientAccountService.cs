using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Client_settings;
using BookHub.Core.DTOs.HobbyHub;
using BookHub.Core.DTOs.SellBook;
using BookHub.Core.DTOs.Transaction;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class ClientAccountService: IClientAccountService
    {
        private readonly IClientAccountRepository _clientRepository;
        public ClientAccountService(IClientAccountRepository clientRepository)
        {
            _clientRepository = clientRepository;
        }

        public async Task<AllClientBookingDTO> GetClientBookingsAsync(Guid clientId)
        {
            return await _clientRepository.GetClientBookingsAsync(clientId);
        }

        public async Task CancelRoomBookingAsync(int bookingId)
        {
            await _clientRepository.CancelRoomBookingAsync(bookingId);
        }

        public async Task UpdateRoomBookingAsync(
            int bookingId,
            RoomBookingRequestDTO request)
        {
            await _clientRepository.UpdateRoomBookingAsync(
                bookingId, request);
        }
        public async Task<ClientMyListingsDTO> GetMyListingsAsync(
    Guid clientId,
    string? status,
    string? search)
        {
            return await _clientRepository.GetMyListingsAsync(
                clientId,
                status,
                search);
        }

        public async Task<bool> UpdateListingStatusAsync(
            Guid clientId,
            int listedBookId,
            string status)
        {
            return await _clientRepository.UpdateListingStatusAsync(
                clientId,
                listedBookId,
                status);
        }
        public async Task UpdateListedBookAsync(
    int listedBookId,
    EditListedBookDTO request)
        {
            await _clientRepository.UpdateListedBookAsync(
                listedBookId,
                request);
        }
        public async Task<bool> DeleteListingAsync(
            Guid clientId,
            int listedBookId)
        {
            return await _clientRepository.DeleteListingAsync(
                clientId,
                listedBookId);
        }

        // cancel reading space room

        public async Task CancelBookingAsync(Guid clientId, int bookingId)
        {
            await _clientRepository.CancelBookingAsync(clientId, bookingId);
        }

        // reschedule reading space room

        public async Task<RescheduleBookingResponseDto> RescheduleReadingSpaceBookingAsync(
    Guid clientId,
    int bookingId,
    RescheduleBookingRequestDto dto)
        {
            return await _clientRepository.RescheduleReadingSpaceBookingAsync(clientId, bookingId, dto);
        }

        // complete transaction 

        public async Task<CheckoutResponseDto> CheckoutCartAsync(Guid clientId, CheckoutRequestDto dto)
        {
            return await _clientRepository.CheckoutCartAsync(clientId, dto);
        }

    }
}
