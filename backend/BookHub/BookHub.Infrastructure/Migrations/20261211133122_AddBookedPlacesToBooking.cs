using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BookHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddBookedPlacesToBooking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Booked_Places",
                table: "Booking",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Booked_Places",
                table: "Booking");
        }
    }
}
