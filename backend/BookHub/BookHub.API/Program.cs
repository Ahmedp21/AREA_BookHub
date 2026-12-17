using BookHub.Core.Domain.Entities;
using BookHub.Core.Domain.RepositoryContracts;
using BookHub.Core.Interfaces;
using BookHub.Core.ServiceContracts;
using BookHub.Core.Services;
using BookHub.Infrastructure.Persistence;
using BookHub.Infrastructure.Repositories;
using BookHub.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;

namespace BookHub.API
{
    public class Program
    {
        public async static Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.

            builder.Services.AddControllers();
            // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
            //builder.Services.AddOpenApi();

            builder.Services.AddEndpointsApiExplorer();

            builder.Services.AddSwaggerGen(options =>
            {
                options.SwaggerDoc("v1", new OpenApiInfo
                {
                    Title = "BookHub API",
                    Version = "v1"
                });

                options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Name = "Authorization",
                    Type = SecuritySchemeType.Http,
                    Scheme = "Bearer",
                    BearerFormat = "JWT",
                    In = ParameterLocation.Header,
                    Description = "Enter your JWT token here"
                });

                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                        {
                            new OpenApiSecurityScheme
                            {
                                Reference = new OpenApiReference
                                {
                                    Type = ReferenceType.SecurityScheme,
                                    Id = "Bearer"
                                }
                            },
                            Array.Empty<string>()
                        }
                });
            });

            // Register BookHubDbContext 

            builder.Services.AddDbContext<BookHubDbContext>(options =>
            {
                options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"));
            });

            // Register IdentityCore with table User and BookHubDbContext

            builder.Services.AddIdentityCore<User>(options =>
            {
                options.Password.RequireDigit = true;
                options.Password.RequiredLength = 6;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.User.RequireUniqueEmail = true;
            })
                .AddEntityFrameworkStores<BookHubDbContext>()
                .AddDefaultTokenProviders();


            // active system of JWT Bearer

            builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
                .AddJwtBearer(options =>
                {
                    options.TokenValidationParameters = new TokenValidationParameters                    {
                        ValidateIssuer = true,
                        ValidateAudience = true,
                        ValidateLifetime = true,
                        ValidateIssuerSigningKey = true,
                        ValidIssuer = builder.Configuration["Jwt:Issuer"],
                        ValidAudience = builder.Configuration["Jwt:Audience"],
                        IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
                    };
                });

            builder.Services.AddAuthorization();
            builder.Services.AddHttpContextAccessor();

            builder.Services.AddScoped<IHobbyHubRepository, HobbyHubRepository>();
            builder.Services.AddScoped<IHobbyBookingRepository, HobbyBookingRepository>();

            builder.Services.AddScoped<IHobbyHubService, HobbyHubService>();

            builder.Services.AddScoped<ISystemAdminRepository, SystemAdminRepository>();
            builder.Services.AddScoped<IClientAccountRepository, ClientAccountRepository>();

            builder.Services.AddScoped<IClientAccountService, ClientAccountService>();
            builder.Services.AddScoped<ISystemAdminService, SystemAdminService>();
            builder.Services.AddScoped<IHobbyHubService, HobbyHubService>();
            builder.Services.AddScoped<ISellBookRepository, SellBookRepository>();
            builder.Services.AddScoped<IHubAdminRepository, HubAdminRepository>();

            builder.Services.AddScoped<IBookRepository, BookRepository>();
            builder.Services.AddScoped<IBookService, BookService>();
            builder.Services.AddScoped<IHubAdminService, HubAdminService>();


            builder.Services.AddScoped<IReadingSpaceRepository, ReadingSpaceRepository>();
            builder.Services.AddScoped<IReadingSpaceService, ReadingSpaceService>();
            builder.Services.AddScoped<IAuthRepository, AuthRepository>();
            builder.Services.AddScoped<IAuthServic, AuthService>();
            builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();
            builder.Services.AddScoped<ICategoryService, CategoryService>();
            builder.Services.AddScoped<IBookCatalogRepository, BookCatalogRepository>();
            builder.Services.AddScoped<IBookCatalogService, BookCatalogService>();
            builder.Services.AddScoped<IListingRepository, ListingRepository>();
            builder.Services.AddScoped<IListingService, ListingService>();
            builder.Services.AddScoped<ILibraryProfileRepository, LibraryProfileRepository>();
            builder.Services.AddScoped<ILibraryProfileService, LibraryProfileService>();
            builder.Services.AddScoped<IRentRepository, RentRepository>();
            builder.Services.AddScoped<IRentService, RentService>();
            builder.Services.AddScoped<IOrderRepository, OrderRepository>();
            builder.Services.AddScoped<IOrderService, OrderService>();
            builder.Services.AddScoped<ISystemAdminClientRepository, SystemAdminClientRepository>();
            builder.Services.AddScoped<ISystemAdminClientService , SystemAdminClientService>();
            builder.Services.AddScoped<ISystemAdminProfileRepository, SystemAdminProfileRepository>();
            builder.Services.AddScoped<ISystemAdminProfileService, SystemAdminProfileService>();
            builder.Services.AddScoped<IClientSettingsRepository, ClientSettingsRepository>();
            builder.Services.AddScoped<IClientSettingsService, ClientSettingsService>();
            builder.Services.AddScoped<IClientLendingsRepository, ClientLendingsRepository>();
            builder.Services.AddScoped<IClientLendingsService, ClientLendingsService>();
            builder.Services.AddScoped<IClientOverviewRepository, ClientOverviewRepository>();
            builder.Services.AddScoped<IClientOverviewService, ClientOverviewService>();
            builder.Services.AddScoped<ILibraryOverviewRepository, LibraryOverviewRepository>();
            builder.Services.AddScoped<ILibraryOverviewService, LibraryOverviewService>();
            builder.Services.AddScoped<IReadingSpaceAdminRepository, ReadingSpaceAdminRepository>();
            builder.Services.AddScoped<IReadingSpaceAdminService, ReadingSpaceAdminService>();

            builder.Services.AddScoped<IHobbyHubService, HobbyHubService>();
            builder.Services.AddScoped<ISellBookService, SellBookService>();

            var app = builder.Build();

            // Configure the HTTP request pipeline.
            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            if (!app.Environment.IsDevelopment())
            {
                app.UseHttpsRedirection();
            }

            app.UseAuthentication();

            app.UseAuthorization();


            app.MapControllers();

            using (var scope = app.Services.CreateScope())
            {
                var services = scope.ServiceProvider;
                var config = services.GetRequiredService<IConfiguration>();
                var adminEmail = config["SystemAdmin:Email"];
                var adminPassword = config["SystemAdmin:Password"];

                if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
                {
                    var userManager = services.GetRequiredService<UserManager<User>>();
                    var context = services.GetRequiredService<BookHubDbContext>();

                    var existingAdmin = await userManager.FindByEmailAsync(adminEmail);
                    if (existingAdmin == null)
                    {
                        var adminUser = new User
                        {
                            Id = Guid.NewGuid(),
                            UserName = adminEmail,
                            Email = adminEmail,
                            EmailConfirmed = true,
                            Fname = "System",
                            Lname = "Admin",
                            AccountStatus = "Active",
                            RegistrationDate = DateTime.UtcNow
                        };

                        var result = await userManager.CreateAsync(adminUser, adminPassword);
                        if (result.Succeeded)
                        {
                            context.SystemAdministrators.Add(new SystemAdministrator
                            {
                                UserId = adminUser.Id
                            });
                            await context.SaveChangesAsync();
                        }
                    }
                }
            }

            app.Run();
        }
    }
}
