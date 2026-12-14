using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BookHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddedStatusToBookingTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "status",
                table: "Booking",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "status",
                table: "Booking");
        }
    }
}
