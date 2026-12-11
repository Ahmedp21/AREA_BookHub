using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BookHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRoomNameToBookingListed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            

            migrationBuilder.AddColumn<string>(
                name: "Room_Name",
                table: "Booking_Listed",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Booking_Listed_Hub_ID_Room_Name",
                table: "Booking_Listed",
                columns: new[] { "Hub_ID", "Room_Name" });

            migrationBuilder.AddForeignKey(
                name: "FK_Booking_Listed_Room_Hub_ID_Room_Name",
                table: "Booking_Listed",
                columns: new[] { "Hub_ID", "Room_Name" },
                principalTable: "Room",
                principalColumns: new[] { "Hub_ID", "Name" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Booking_Listed_Room_Hub_ID_Room_Name",
                table: "Booking_Listed");

            migrationBuilder.DropIndex(
                name: "IX_Booking_Listed_Hub_ID_Room_Name",
                table: "Booking_Listed");

            migrationBuilder.DropColumn(
                name: "Room_Name",
                table: "Booking_Listed");

            migrationBuilder.CreateIndex(
                name: "IX_Booking_Listed_Hub_ID",
                table: "Booking_Listed",
                column: "Hub_ID");
        }
    }
}
