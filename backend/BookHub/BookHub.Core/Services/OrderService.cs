using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Order_Transaction;
using BookHub.Core.ServiceContracts;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Services
{
    public class OrderService : IOrderService
    {
        private readonly IOrderRepository _orderRepository;

        public OrderService(IOrderRepository orderRepository)
        {
            _orderRepository = orderRepository;
        }
        public async Task<OrderResponseDto?> CancelOrderAsync(Guid libraryAdminId, int orderId)
        {
            return await _orderRepository.CancelOrderAsync(libraryAdminId, orderId);
        }

        public async Task<List<OrderResponseDto>> GetAllOrdersAsync(Guid libraryAdminId)
        {
            return await _orderRepository.GetAllOrdersAsync(libraryAdminId);
        }

        public async Task<OrderResponseDto?> GetOrderByIdAsync(Guid libraryAdminId, int orderId)
        {
            return await _orderRepository.GetOrderByIdAsync(libraryAdminId, orderId);
        }
    }
}
