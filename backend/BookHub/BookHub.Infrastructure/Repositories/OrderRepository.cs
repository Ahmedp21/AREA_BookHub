using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.DTOs.Library_Admin.Order_Transaction;
using BookHub.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BookHub.Infrastructure.Repositories
{
    public class OrderRepository : IOrderRepository
    {
        private readonly BookHubDbContext _context;

        public OrderRepository(BookHubDbContext context)
        {
            _context = context;
        }

        private async Task<int> GetLibraryIdAsync(Guid libraryAdminId)
        {
            var libraryId = await _context.Libraries
                .Where(l => l.LibraryAdminId == libraryAdminId)
                .Select(l => (int?)l.LibraryId)
                .FirstOrDefaultAsync();

            if (!libraryId.HasValue)
                throw new InvalidOperationException("Library not found for this administrator.");

            return libraryId.Value;
        }

        private static OrderResponseDto MapToDto(Order o)
        {
            var libraryItems = o.OrderItems.Select(oi => new OrderItemResponseDto
            {
                OrderItemId = oi.OrderItemId,
                ListingId = oi.ListedBookId,
                BookTitle = oi.ListedBook.Book.Title,
                Quantity = oi.Quantity,
                UnitPrice = oi.ListedBook.Price
            }).ToList();

            return new OrderResponseDto
            {
                OrderId = o.OrderId,
                TransactionId = o.Transaction?.OrderId,
                ClientId = o.ClientId,
                ClientName = $"{o.Client.ClientNavigation.Fname} {o.Client.ClientNavigation.Lname}".Trim(),
                ClientEmail = o.Client.ClientNavigation.Email ?? string.Empty,
                ItemCount = libraryItems.Sum(i => i.Quantity),
                PaymentMethod = o.Transaction?.PaymentMethod ?? "N/A",
                Datetime = o.Transaction?.Datetime,
                TotalPrice = libraryItems.Sum(i => i.Subtotal),
                Status = o.Status,
                Items = libraryItems
            };
        }
        public async Task<OrderResponseDto?> CancelOrderAsync(Guid libraryAdminId, int orderId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var order = await _context.Orders
                .Include(o => o.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .Include(o => o.Transaction)
                .Include(o => o.OrderItems.Where(oi => oi.ListedBook.ProviderId == libraryId))
                    .ThenInclude(oi => oi.ListedBook)
                        .ThenInclude(lb => lb.Book)
                .FirstOrDefaultAsync(o =>
                    o.OrderId == orderId &&
                    o.OrderItems.Any(oi => oi.ListedBook.ProviderId == libraryId));

            if (order == null)
                return null;

            if (string.Equals(order.Status, "Cancelled", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("This order is already cancelled.");

            order.Status = "Cancelled";

            foreach (var item in order.OrderItems)
            {
                item.ListedBook.Quantity += item.Quantity;
                if (item.ListedBook.Status == "Out of Stock" && item.ListedBook.Quantity > 0)
                    item.ListedBook.Status = "Available";
            }

            await _context.SaveChangesAsync();
            return MapToDto(order);
        }

        public async Task<List<OrderResponseDto>> GetAllOrdersAsync(Guid libraryAdminId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var orderIds = await _context.Database
                .SqlQuery<int>($"EXEC sp_GetLibraryOrders @LibraryId = {libraryId}")
                .ToListAsync();

            if (orderIds.Count == 0)
                return new List<OrderResponseDto>();

            var orders = await _context.Orders
                .AsNoTracking()
                .Where(o => orderIds.Contains(o.OrderId))
                .Include(o => o.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .Include(o => o.Transaction)
                .Include(o => o.OrderItems.Where(oi => oi.ListedBook.ProviderId == libraryId))
                    .ThenInclude(oi => oi.ListedBook)
                        .ThenInclude(lb => lb.Book)
                .OrderByDescending(o => o.Transaction != null ? o.Transaction.Datetime : DateTime.MinValue)
                .ThenByDescending(o => o.OrderId)
                .ToListAsync();

            return orders.Select(MapToDto).ToList();
        }

        public async Task<OrderResponseDto?> GetOrderByIdAsync(Guid libraryAdminId, int orderId)
        {
            var libraryId = await GetLibraryIdAsync(libraryAdminId);

            var order = await _context.Orders
                .AsNoTracking()
                .Where(o => o.OrderId == orderId && o.OrderItems.Any(oi => oi.ListedBook.ProviderId == libraryId))
                .Include(o => o.Client)
                    .ThenInclude(c => c.ClientNavigation)
                .Include(o => o.Transaction)
                .Include(o => o.OrderItems.Where(oi => oi.ListedBook.ProviderId == libraryId))
                    .ThenInclude(oi => oi.ListedBook)
                        .ThenInclude(lb => lb.Book)
                .FirstOrDefaultAsync();

            return order == null ? null : MapToDto(order);
        }
    }
}
