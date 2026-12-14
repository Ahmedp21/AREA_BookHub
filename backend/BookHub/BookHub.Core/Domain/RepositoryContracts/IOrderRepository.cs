using BookHub.Core.DTOs.Library_Admin.Order_Transaction;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Core.Domain.RepositoryContracts
{
    public interface IOrderRepository
    {
        Task<List<OrderResponseDto>> GetAllOrdersAsync(Guid libraryAdminId);
        Task<OrderResponseDto?> GetOrderByIdAsync(Guid libraryAdminId, int orderId);
        Task<OrderResponseDto?> CancelOrderAsync(Guid libraryAdminId, int orderId);
    }
}
