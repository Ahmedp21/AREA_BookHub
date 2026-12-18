using System;
using System.Collections.Generic;
using BookHub.Core.Domain.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace BookHub.Infrastructure.Persistence;

public partial class BookHubDbContext : IdentityUserContext<User , Guid>
{
    public BookHubDbContext(DbContextOptions<BookHubDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<AvailableEquipment> AvailableEquipments { get; set; }

    public virtual DbSet<Book> Books { get; set; }

    public virtual DbSet<BookCategory> BookCategories { get; set; }

    public virtual DbSet<Booking> Bookings { get; set; }

    public virtual DbSet<BookingInclude> BookingIncludes { get; set; }

    public virtual DbSet<BookingListed> BookingListeds { get; set; }

    public virtual DbSet<Client> Clients { get; set; }

    public virtual DbSet<Equipment> Equipment { get; set; }

    public virtual DbSet<HobbyBooking> HobbyBookings { get; set; }

    public virtual DbSet<HobbyCategory> HobbyCategories { get; set; }

    public virtual DbSet<HobbyHub> HobbyHubs { get; set; }

    public virtual DbSet<Hub> Hubs { get; set; }

    public virtual DbSet<HubAdministrator> HubAdministrators { get; set; }

    public virtual DbSet<HubLocation> HubLocations { get; set; }

    public virtual DbSet<Library> Libraries { get; set; }

    public virtual DbSet<LibraryAdministrator> LibraryAdministrators { get; set; }

    public virtual DbSet<LibraryLocation> LibraryLocations { get; set; }

    public virtual DbSet<ListedBook> ListedBooks { get; set; }

    public virtual DbSet<NormalBooking> NormalBookings { get; set; }

    public virtual DbSet<Order> Orders { get; set; }

    public virtual DbSet<OrderItem> OrderItems { get; set; }

    public virtual DbSet<Provider> Providers { get; set; }

    public virtual DbSet<ReadingSpaceHub> ReadingSpaceHubs { get; set; }

    public virtual DbSet<Rent> Rents { get; set; }

    public virtual DbSet<Room> Rooms { get; set; }

    public virtual DbSet<SystemAdministrator> SystemAdministrators { get; set; }

    public virtual DbSet<Transaction> Transactions { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        

        modelBuilder.Entity<AvailableEquipment>(entity =>
        {
            entity.HasKey(e => e.AvailableEquipmentId).HasName("PK__Availabl__266D0E03A56D8766");

            entity.ToTable("Available_Equipment");

            entity.Property(e => e.AvailableEquipmentId).HasColumnName("Available_Equipment_ID");
            entity.Property(e => e.EquipmentId).HasColumnName("Equipment_ID");
            entity.Property(e => e.HubId).HasColumnName("Hub_ID");
            entity.Property(e => e.PricePerHour)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("Price_Per_Hour");

            entity.HasOne(d => d.Equipment).WithMany(p => p.AvailableEquipments)
                .HasForeignKey(d => d.EquipmentId)
                .HasConstraintName("FK__Available__Equip__10216507");

            entity.HasOne(d => d.Hub).WithMany(p => p.AvailableEquipments)
                .HasForeignKey(d => d.HubId)
                .HasConstraintName("FK__Available__Hub_I__0F2D40CE");
        });

        modelBuilder.Entity<Book>(entity =>
        {
            entity.HasKey(e => e.BookId).HasName("PK__Book__C223F3945A7A2023");

            entity.ToTable("Book");

            entity.Property(e => e.BookId).HasColumnName("Book_ID");
            entity.Property(e => e.Author).HasMaxLength(100);
            entity.Property(e => e.Description).HasMaxLength(1000);
            entity.Property(e => e.DigitalOrPhysical)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("Digital_OR_Physical");
            entity.Property(e => e.Title).HasMaxLength(100);
            entity.Property(e => e.Url)
                .HasMaxLength(500)
                .IsUnicode(false)
                .HasColumnName("URL");

            entity.HasMany(d => d.Categories).WithMany(p => p.Books)
                .UsingEntity<Dictionary<string, object>>(
                    "BookCategoryBook",
                    r => r.HasOne<BookCategory>().WithMany()
                        .HasForeignKey("CategoryId")
                        .HasConstraintName("FK__Book_Cate__Categ__4E53A1AA"),
                    l => l.HasOne<Book>().WithMany()
                        .HasForeignKey("BookId")
                        .HasConstraintName("FK__Book_Cate__Book___4D5F7D71"),
                    j =>
                    {
                        j.HasKey("BookId", "CategoryId").HasName("PK__Book_Cat__34F8CB40C2092211");
                        j.ToTable("Book_Category_Book");
                        j.IndexerProperty<int>("BookId").HasColumnName("Book_ID");
                        j.IndexerProperty<int>("CategoryId").HasColumnName("Category_ID");
                    });
        });

        modelBuilder.Entity<BookCategory>(entity =>
        {
            entity.HasKey(e => e.CategoryId).HasName("PK__Book_Cat__6DB38D4E3378E742");

            entity.ToTable("Book_Category");

            entity.HasIndex(e => e.CategoryName, "UQ__Book_Cat__B35EB419C83A0749").IsUnique();

            entity.Property(e => e.CategoryId).HasColumnName("Category_ID");
            entity.Property(e => e.CategoryName)
                .HasMaxLength(50)
                .HasColumnName("Category_Name");
            entity.Property(e => e.Description).HasMaxLength(500);
        });

        modelBuilder.Entity<Booking>(entity =>
        {
            entity.HasKey(e => e.BookingId).HasName("PK__Booking__35ABFDE0332E7585");

            entity.ToTable("Booking");

            entity.Property(e => e.BookingId).HasColumnName("Booking_ID");
            entity.Property(e => e.ClientId).HasColumnName("Client_ID");
            entity.Property(e => e.EndTime).HasColumnName("End_Time");
            entity.Property(e => e.ListingId).HasColumnName("Listing_ID");
            entity.Property(e => e.StartTime).HasColumnName("Start_Time");
            entity.Property(e => e.TotalPrice)
                .HasColumnType("decimal(10, 2)")
                .HasColumnName("Total_Price");
            entity.Property(e => e.BookedPlaces)
            .HasColumnName("Booked_Places");

            entity.HasOne(d => d.Client).WithMany(p => p.Bookings)
                .HasForeignKey(d => d.ClientId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Booking__Client___2057CCD0");

            entity.HasOne(d => d.Listing).WithMany(p => p.Bookings)
                .HasForeignKey(d => d.ListingId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Booking__Listing__214BF109");
        });

        modelBuilder.Entity<BookingInclude>(entity =>
        {
            entity.HasKey(e => new { e.BookingId, e.AvailableEquipmentId }).HasName("PK__Booking___17CD2D00FA0B1227");

            entity.ToTable("Booking_Includes");

            entity.Property(e => e.BookingId).HasColumnName("Booking_ID");
            entity.Property(e => e.AvailableEquipmentId).HasColumnName("Available_Equipment_ID");
            entity.Property(e => e.BookedQuantity)
                .HasDefaultValue(1)
                .HasColumnName("Booked_Quantity");

            entity.HasOne(d => d.AvailableEquipment).WithMany(p => p.BookingIncludes)
                .HasForeignKey(d => d.AvailableEquipmentId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Booking_I__Avail__2CBDA3B5");

            entity.HasOne(d => d.Booking).WithMany(p => p.BookingIncludes)
                .HasForeignKey(d => d.BookingId)
                .HasConstraintName("FK__Booking_I__Booki__2BC97F7C");
        });

        modelBuilder.Entity<BookingListed>(entity =>
        {
            entity.HasKey(e => e.ListingId).HasName("PK__Booking___A91E6F4D21CA2700");

            entity.ToTable("Booking_Listed");

            entity.Property(e => e.ListingId).HasColumnName("Listing_ID");
            entity.Property(e => e.AvailablePlaces).HasColumnName("Available_Places");
            entity.Property(e => e.HubId).HasColumnName("Hub_ID");
            entity.Property(e => e.Type)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.RoomName)
            .HasMaxLength(50)
            .IsRequired(false)
            .HasColumnName("Room_Name");

            entity.HasOne(d => d.Hub).WithMany(p => p.BookingListeds)
                .HasForeignKey(d => d.HubId)
                .HasConstraintName("FK__Booking_L__Hub_I__1A9EF37A");

            entity
            .HasOne<Room>()
            .WithMany()
            .HasForeignKey(bl => new { bl.HubId, bl.RoomName })
            .HasPrincipalKey(r => new { r.HubId, r.Name });
        });

        modelBuilder.Entity<Client>(entity =>
        {
            entity.HasKey(e => e.ClientId).HasName("PK__Client__75A5D7182790588C");

            entity.ToTable("Client");

            entity.HasIndex(e => e.ProviderId, "UQ__Client__6543BAF5F963063E").IsUnique();

            entity.Property(e => e.ClientId)
                .ValueGeneratedNever()
                .HasColumnName("Client_ID");
            entity.Property(e => e.ProviderId).HasColumnName("Provider_ID");

            entity.HasOne(d => d.ClientNavigation).WithOne(p => p.Client)
                .HasForeignKey<Client>(d => d.ClientId)
                .HasConstraintName("FK__Client__Client_I__3D2915A8");

            entity.HasOne(d => d.Provider).WithOne(p => p.Client)
                .HasForeignKey<Client>(d => d.ProviderId)
                .HasConstraintName("FK__Client__Provider__3E1D39E1");
        });

        modelBuilder.Entity<Equipment>(entity =>
        {
            entity.HasKey(e => e.EquipmentId).HasName("PK__Equipmen__C0F077C58A67AE89");

            entity.HasIndex(e => e.Name, "UQ__Equipmen__737584F67701CA72").IsUnique();

            entity.Property(e => e.EquipmentId).HasColumnName("Equipment_ID");
            entity.Property(e => e.Name).HasMaxLength(100);
        });

        modelBuilder.Entity<HobbyBooking>(entity =>
        {
            entity.HasKey(e => e.BookingId).HasName("PK__Hobby_Bo__35ABFDE055249EA9");

            entity.ToTable("Hobby_Booking");

            entity.Property(e => e.BookingId)
                .ValueGeneratedNever()
                .HasColumnName("Booking_ID");

            entity.HasOne(d => d.Booking).WithOne(p => p.HobbyBooking)
                .HasForeignKey<HobbyBooking>(d => d.BookingId)
                .HasConstraintName("FK__Hobby_Boo__Booki__2704CA5F");
        });

        modelBuilder.Entity<HobbyCategory>(entity =>
        {
            entity.HasKey(e => e.CategoryId).HasName("PK__Hobby_Ca__6DB38D4E5FFE2718");

            entity.ToTable("Hobby_Category");

            entity.HasIndex(e => e.Name, "UQ__Hobby_Ca__737584F6B69372F9").IsUnique();

            entity.Property(e => e.CategoryId).HasColumnName("Category_ID");
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.Name).HasMaxLength(50);
        });

        modelBuilder.Entity<HobbyHub>(entity =>
        {
            entity.HasKey(e => e.HubId).HasName("PK__Hobby_Hu__1366B8E86B882269");

            entity.ToTable("Hobby_Hub");

            entity.Property(e => e.HubId)
                .ValueGeneratedNever()
                .HasColumnName("Hub_ID");

            entity.HasOne(d => d.Hub).WithOne(p => p.HobbyHub)
                .HasForeignKey<HobbyHub>(d => d.HubId)
                .HasConstraintName("FK__Hobby_Hub__Hub_I__7B264821");

            entity.HasMany(d => d.Categories).WithMany(p => p.Hubs)
                .UsingEntity<Dictionary<string, object>>(
                    "HobbyHubCategory",
                    r => r.HasOne<HobbyCategory>().WithMany()
                        .HasForeignKey("CategoryId")
                        .HasConstraintName("FK__Hobby_Hub__Categ__01D345B0"),
                    l => l.HasOne<HobbyHub>().WithMany()
                        .HasForeignKey("HubId")
                        .HasConstraintName("FK__Hobby_Hub__Hub_I__00DF2177"),
                    j =>
                    {
                        j.HasKey("HubId", "CategoryId").HasName("PK__Hobby_Hu__E5BD803C53BF4055");
                        j.ToTable("Hobby_Hub_Category");
                        j.IndexerProperty<int>("HubId").HasColumnName("Hub_ID");
                        j.IndexerProperty<int>("CategoryId").HasColumnName("Category_ID");
                    });
        });

        modelBuilder.Entity<Hub>(entity =>
        {
            entity.HasKey(e => e.HubId).HasName("PK__Hub__1366B8E81490D553");

            entity.ToTable("Hub");

            entity.Property(e => e.HubId).HasColumnName("Hub_ID");
            entity.Property(e => e.HubAdminId).HasColumnName("Hub_Admin_ID");
            entity.Property(e => e.HubName)
                .HasMaxLength(100)
                .HasColumnName("Hub_Name");
            entity.Property(e => e.OpeningHours)
                .HasMaxLength(100)
                .HasColumnName("Opening_Hours");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .IsUnicode(false);

            entity.HasOne(d => d.HubAdmin).WithMany(p => p.Hubs)
                .HasForeignKey(d => d.HubAdminId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Hub__Hub_Admin_I__70A8B9AE");
        });

        modelBuilder.Entity<HubAdministrator>(entity =>
        {
            entity.HasKey(e => e.HubAdminId).HasName("PK__Hub_Admi__206D9190136E3666");

            entity.ToTable("Hub_Administrator");

            entity.Property(e => e.HubAdminId)
                .ValueGeneratedNever()
                .HasColumnName("Hub_Admin_ID");

            entity.HasOne(d => d.User).WithOne(p => p.HubAdministrator)
                .HasForeignKey<HubAdministrator>(d => d.HubAdminId)
                .HasConstraintName("FK__Hub_Admin__User___367C1819");
        });

        modelBuilder.Entity<HubLocation>(entity =>
        {
            entity.HasKey(e => new { e.HubId, e.Location });

            entity.ToTable("Hub_Location");

            entity.Property(e => e.HubId).HasColumnName("Hub_ID");
            entity.Property(e => e.Location)
                .HasMaxLength(255)
                .HasColumnName("Hub_Location");

            entity.HasOne(d => d.Hub)
                .WithMany(p => p.HubLocations)
                .HasForeignKey(d => d.HubId)
                .HasConstraintName("FK_Hub_Location_Hub");
        });

        modelBuilder.Entity<Library>(entity =>
        {
            entity.HasKey(e => e.LibraryId).HasName("PK__Library__A5509851083A6BD9");

            entity.ToTable("Library");

            entity.Property(e => e.LibraryId)
                .ValueGeneratedNever()
                .HasColumnName("Library_ID");
            entity.Property(e => e.LibraryAdminId).HasColumnName("Library_Admin_ID");
            entity.Property(e => e.Name).HasMaxLength(100);
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.OpeningHours)
                .HasMaxLength(100)
                .HasColumnName("Opening_Hours");

            entity.HasOne(d => d.LibraryAdmin).WithMany(p => p.Libraries)
                .HasForeignKey(d => d.LibraryAdminId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Library__Library__41EDCAC5");

            entity.HasOne(d => d.LibraryNavigation).WithOne(p => p.Library)
                .HasForeignKey<Library>(d => d.LibraryId)
                .HasConstraintName("FK__Library__Library__40F9A68C");
        });

        modelBuilder.Entity<LibraryAdministrator>(entity =>
        {
            entity.HasKey(e => e.LibraryAdminId).HasName("PK__Library___206D919049F9D1F8");

            entity.ToTable("Library_Administrator");

            entity.Property(e => e.LibraryAdminId)
                .ValueGeneratedNever()
                .HasColumnName("Library_Admin_ID");

            entity.HasOne(d => d.User).WithOne(p => p.LibraryAdministrator)
                .HasForeignKey<LibraryAdministrator>(d => d.LibraryAdminId)
                .HasConstraintName("FK__Library_A__User___339FAB6E");
        });

        modelBuilder.Entity<LibraryLocation>(entity =>
        {
            entity.HasKey(e => new { e.LibraryId, e.LibraryLocation1 }).HasName("PK__Library___0AEABEC251DEE3B6");

            entity.ToTable("Library_Location");

            entity.Property(e => e.LibraryId).HasColumnName("Library_ID");
            entity.Property(e => e.LibraryLocation1)
                .HasMaxLength(200)
                .HasColumnName("Library_Location");

            entity.HasOne(d => d.Library).WithMany(p => p.LibraryLocations)
                .HasForeignKey(d => d.LibraryId)
                .HasConstraintName("FK__Library_L__Libra__44CA3770");
        });

        modelBuilder.Entity<ListedBook>(entity =>
        {
            entity.HasKey(e => e.ListedBookId).HasName("PK__Listed_B__20FE16F15684FBAD");

            entity.ToTable("Listed_Book");

            entity.Property(e => e.ListedBookId).HasColumnName("Listed_Book_ID");
            entity.Property(e => e.BookId).HasColumnName("Book_ID");
            entity.Property(e => e.Price).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.ProviderId).HasColumnName("Provider_ID");
            entity.Property(e => e.RentCapability).HasColumnName("Rent_Capability");
            entity.Property(e => e.RentPricePerWeek)
                .HasColumnType("decimal(10, 2)")
                .HasColumnName("Rent_Price_Per_Week");
            entity.Property(e => e.Status)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasDefaultValue("Available");

            entity.HasOne(d => d.Book).WithMany(p => p.ListedBooks)
                .HasForeignKey(d => d.BookId)
                .HasConstraintName("FK__Listed_Bo__Book___56E8E7AB");

            entity.HasOne(d => d.Provider).WithMany(p => p.ListedBooks)
                .HasForeignKey(d => d.ProviderId)
                .HasConstraintName("FK__Listed_Bo__Provi__57DD0BE4");
        });

        modelBuilder.Entity<NormalBooking>(entity =>
        {
            entity.HasKey(e => e.BookingId).HasName("PK__Normal_B__35ABFDE04CBB9A0D");

            entity.ToTable("Normal_Booking");

            entity.Property(e => e.BookingId)
                .ValueGeneratedNever()
                .HasColumnName("Booking_ID");

            entity.HasOne(d => d.Booking).WithOne(p => p.NormalBooking)
                .HasForeignKey<NormalBooking>(d => d.BookingId)
                .HasConstraintName("FK__Normal_Bo__Booki__24285DB4");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(e => e.OrderId).HasName("PK__Order__F1E4639B6545B59C");

            entity.ToTable("Order");

            entity.Property(e => e.OrderId).HasColumnName("Order_ID");
            entity.Property(e => e.ClientId).HasColumnName("Client_ID");
            entity.Property(e => e.ItemCount).HasColumnName("Item_Count");

            entity.HasOne(d => d.Client).WithMany(p => p.Orders)
                .HasForeignKey(d => d.ClientId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Order__Client_ID__5CA1C101");
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasKey(e => e.OrderItemId).HasName("PK__Order_It__4845680170982632");

            entity.ToTable("Order_Item");

            entity.Property(e => e.OrderItemId).HasColumnName("Order_Item_ID");
            entity.Property(e => e.ListedBookId).HasColumnName("Listed_Book_ID");
            entity.Property(e => e.OrderId).HasColumnName("Order_ID");
            entity.Property(e => e.Quantity).HasDefaultValue(1);

            entity.HasOne(d => d.ListedBook).WithMany(p => p.OrderItems)
                .HasForeignKey(d => d.ListedBookId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Order_Ite__Liste__6166761E");

            entity.HasOne(d => d.Order).WithMany(p => p.OrderItems)
                .HasForeignKey(d => d.OrderId)
                .HasConstraintName("FK__Order_Ite__Order__625A9A57");
        });

        modelBuilder.Entity<Provider>(entity =>
        {
            entity.HasKey(e => e.ProviderId).HasName("PK__Provider__6543BAF4D309DA13");

            entity.ToTable("Provider");

            entity.Property(e => e.ProviderId).HasColumnName("Provider_ID");
            entity.Property(e => e.Type)
                .HasMaxLength(20)
                .IsUnicode(false);
        });

        modelBuilder.Entity<ReadingSpaceHub>(entity =>
        {
            entity.HasKey(e => e.HubId).HasName("PK__Reading___1366B8E8DB51A524");

            entity.ToTable("Reading_Space_Hub");

            entity.Property(e => e.HubId)
                .ValueGeneratedNever()
                .HasColumnName("Hub_ID");
            entity.Property(e => e.PricePerHour)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("Price_Per_Hour");

            entity.HasOne(d => d.Hub).WithOne(p => p.ReadingSpaceHub)
                .HasForeignKey<ReadingSpaceHub>(d => d.HubId)
                .HasConstraintName("FK__Reading_S__Hub_I__7849DB76");
        });

        modelBuilder.Entity<Rent>(entity =>
        {
            entity.HasKey(e => e.RentId).HasName("PK__Rent__33C086F10B6F00AF");

            entity.ToTable("Rent");

            entity.Property(e => e.RentId).HasColumnName("Rent_ID");
            entity.Property(e => e.ClientId).HasColumnName("Client_ID");
            entity.Property(e => e.EndDate).HasColumnName("End_Date");
            entity.Property(e => e.ListedBookId).HasColumnName("Listed_Book_ID");
            entity.Property(e => e.PaymentMethod)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("Payment_Method");
            entity.Property(e => e.StartDate).HasColumnName("Start_Date");
            entity.Property(e => e.TotalPrice)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("Total_Price");
            entity.Property(e => e.WeeklyPrice)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("Weekly_Price");

            entity.HasOne(d => d.Client).WithMany(p => p.Rents)
                .HasForeignKey(d => d.ClientId)
                .HasConstraintName("FK__Rent__Client_ID__14E61A24");

            entity.HasOne(d => d.ListedBook).WithMany(p => p.Rents)
                .HasForeignKey(d => d.ListedBookId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Rent__Listed_Boo__15DA3E5D");
        });

        modelBuilder.Entity<Room>(entity =>
        {
            entity.HasKey(e => new { e.HubId, e.Name }).HasName("PK__Room__7451E0A75AD630CA");

            entity.ToTable("Room");

            entity.Property(e => e.HubId).HasColumnName("Hub_ID");
            entity.Property(e => e.Name).HasMaxLength(50);
            entity.Property(e => e.PricePerHour)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("Price_Per_Hour");

            entity.HasOne(d => d.Hub).WithMany(p => p.Rooms)
                .HasForeignKey(d => d.HubId)
                .HasConstraintName("FK__Room__Hub_ID__0697FACD");
        });

        modelBuilder.Entity<SystemAdministrator>(entity =>
        {
            entity.HasKey(e => e.UserId).HasName("PK__System_A__206D91906DD4CFA4");

            entity.ToTable("System_Administrator");

            entity.Property(e => e.UserId)
                .ValueGeneratedNever()
                .HasColumnName("User_ID");

            entity.HasOne(d => d.User).WithOne(p => p.SystemAdministrator)
                .HasForeignKey<SystemAdministrator>(d => d.UserId)
                .HasConstraintName("FK__System_Ad__User___30C33EC3");
        });

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.HasKey(e => new { e.OrderId, e.Datetime }).HasName("PK__Transact__B06647F9DC8EAB9E");

            entity.ToTable("Transaction");

            entity.HasIndex(e => e.OrderId, "UQ_Transaction_Order").IsUnique();

            entity.Property(e => e.OrderId).HasColumnName("Order_ID");
            entity.Property(e => e.Datetime).HasDefaultValueSql("(getdate())");
            entity.Property(e => e.PaymentMethod)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("Payment_Method");
            entity.Property(e => e.TotalPrice)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("Total_Price");
            entity.Property(e => e.TotalQuantity).HasColumnName("Total_Quantity");

            entity.HasOne(d => d.Order).WithOne(p => p.Transaction)
                .HasForeignKey<Transaction>(d => d.OrderId)
                .HasConstraintName("FK__Transacti__Order__6DCC4D03");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__User__206D9190011AB889");

            entity.ToTable("User");

            entity.HasIndex(e => e.UserName, "UQ__User__536C85E43995285E").IsUnique();

            entity.HasIndex(e => e.Email, "UQ__User__A9D10534150336C9").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("(newid())")
                .HasColumnName("User_ID");
            entity.Property(e => e.AccountStatus)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasDefaultValue("Active")
                .HasColumnName("Account_Status");
            entity.Property(e => e.City).HasMaxLength(50);
            entity.Property(e => e.Email).HasMaxLength(100);
            entity.Property(e => e.Fname)
                .HasMaxLength(50)
                .HasColumnName("FName");
            entity.Property(e => e.Lname)
                .HasMaxLength(50)
                .HasColumnName("LName");
            entity.Property(e => e.PasswordHash).HasMaxLength(255)
                .HasColumnName("Password");
            entity.Property(e => e.PhoneNumber)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("Phone");
            entity.Property(e => e.RegistrationDate)
                .HasDefaultValueSql("(getdate())")
                .HasColumnName("Registration_Date");
            entity.Property(e => e.Street).HasMaxLength(100);
            entity.Property(e => e.UserName).HasMaxLength(50)
                .HasColumnName("Username");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
