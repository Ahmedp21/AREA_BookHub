using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BookHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddIsClosedToBookingListed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsClosed",
                table: "Booking_Listed",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsClosed",
                table: "Booking_Listed");
        }
    }
}
