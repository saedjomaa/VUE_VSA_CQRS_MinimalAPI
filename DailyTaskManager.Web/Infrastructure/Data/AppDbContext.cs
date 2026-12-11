using DailyTaskManager.Web.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace DailyTaskManager.Web.Infrastructure.Data;

/// <summary>
/// The only data-access type. Handlers use it directly (no repositories): each slice writes the query it needs.
/// One DbSet = one table.
///
/// Inherits from Identity's <see cref="IdentityDbContext{TUser, TRole, TKey}"/>: users AND roles. It adds the
/// Users, Roles and UserRoles DbSets and Identity's tables with their default names (AspNetUsers, AspNetRoles,
/// AspNetUserRoles, AspNetUserClaims, AspNetRoleClaims, AspNetUserLogins, AspNetUserTokens).
/// Identity's UserManager and RoleManager read and write through this same context.
/// </summary>
public sealed class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    // "Users", "Roles" and "UserRoles" come from the base class.
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<Attachment> Attachments => Set<Attachment>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    /// <summary>
    /// Conventions = rules for EVERY property of a type, set once instead of in each configuration.
    /// Every DateTime / DateTime? read from the database is marked as UTC (see UtcDateTimeConverter).
    /// </summary>
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<UtcDateTimeConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // FIRST: Identity configures its tables (AspNetUsers, AspNetUserClaims, ...), keys and indexes.
        // Our configurations below can then add to them.
        base.OnModelCreating(modelBuilder);

        // Loads every IEntityTypeConfiguration<T> class in this project (the Configurations folder).
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
