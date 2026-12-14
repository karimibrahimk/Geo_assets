using Microsoft.EntityFrameworkCore;

namespace GeoAssets.Api.Data;

/// <summary>The whole schema of tech spec §3 (ADR-0017). Constraints here are the last line of defence; the API checks first.</summary>
public sealed class GeoAssetsDb(DbContextOptions<GeoAssetsDb> options) : DbContext(options)
{
    public const string AssetNumberSequence = "AssetNumberSeq";

    public DbSet<User> Users => Set<User>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Asset> Assets => Set<Asset>();

    /// <summary>SQL Server options shared by the app, the CLI, design time and tests.</summary>
    public static void Configure(DbContextOptionsBuilder options, string connectionString) =>
        options.UseSqlServer(connectionString, sql => sql.UseCompatibilityLevel(150));

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.HasSequence<long>(AssetNumberSequence).StartsAt(1).IncrementsBy(1).IsCyclic(false);

        model.Entity<User>(e =>
        {
            e.Property(x => x.Username).HasMaxLength(60);
            e.Property(x => x.UsernameKey).HasMaxLength(60);
            e.HasIndex(x => x.UsernameKey).IsUnique();
            e.Property(x => x.FullName).HasMaxLength(200);
            e.Property(x => x.Role).HasMaxLength(6).IsUnicode(false);
            e.Property(x => x.PasswordHash).HasMaxLength(200).IsUnicode(false);
            e.Property(x => x.Version).IsConcurrencyToken();
            e.ToTable(t => t.HasCheckConstraint("CK_Users_Role", "[Role] IN ('ADMIN','VIEWER')"));
        });

        model.Entity<Session>(e =>
        {
            e.Property(x => x.TokenHash).HasMaxLength(32).IsFixedLength();
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        model.Entity<Category>(e =>
        {
            e.Property(x => x.NameAr).HasMaxLength(100).UseCollation("Latin1_General_100_BIN2");
            e.HasIndex(x => x.NameAr).IsUnique();
            e.Property(x => x.NameEn).HasMaxLength(100);
            e.Property(x => x.NameEnKey).HasMaxLength(100);
            e.HasIndex(x => x.NameEnKey).IsUnique();
            e.Property(x => x.Version).IsConcurrencyToken();
        });

        model.Entity<Asset>(e =>
        {
            e.Property(x => x.Number).HasMaxLength(12).IsUnicode(false);
            e.HasIndex(x => x.Number).IsUnique();
            e.Property(x => x.Name).HasMaxLength(200);
            e.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.NoAction);
            e.Property(x => x.Status).HasMaxLength(5).IsUnicode(false);
            e.Property(x => x.Lat).HasPrecision(10, 7);
            e.Property(x => x.Lng).HasPrecision(10, 7);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.Property(x => x.ImageFile).HasMaxLength(64).IsUnicode(false);
            e.Property(x => x.ImageType).HasMaxLength(4).IsUnicode(false);
            e.Property(x => x.SearchKey).HasMaxLength(400);
            e.HasIndex(x => x.CreateRequestId).IsUnique();
            e.Property(x => x.Version).IsConcurrencyToken();
            e.HasIndex(x => new { x.Archived, x.CategoryId, x.Lat, x.Lng });
            e.HasIndex(x => new { x.Archived, x.Status });
            e.HasIndex(x => new { x.Archived, x.RegisteredOn });
            e.ToTable(t => t.HasCheckConstraint("CK_Assets_Status", "[Status] IN ('GOOD','MAINT','OUT')"));
        });
    }
}
