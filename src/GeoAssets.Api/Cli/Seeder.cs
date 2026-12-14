using System.Diagnostics;
using System.Security.Cryptography;
using GeoAssets.Api.Auth;
using GeoAssets.Api.Data;
using GeoAssets.Api.Domain;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace GeoAssets.Api.Cli;

/// <summary>
/// Demo data (NFR-009, FR-024, ADR-0014): the 3 demo categories, a demo Admin and Viewer with generated passwords,
/// and realistic sample assets at points inside the KSA border. Safe to run again: categories and demo users are
/// created only once; assets are added on each run.
/// </summary>
public sealed class Seeder(GeoAssetsDb db, Passwords passwords, KsaBorder border, TimeProvider time)
{
    /// <summary>Engineering default for a quick demo; performance runs pass <c>--assets</c> (tech spec §8).</summary>
    public const int DefaultAssets = 200;

    /// <summary>Tech spec §8: N active assets plus 5% archived (10,000 + 500).</summary>
    public const int ArchivedPerActive = 20;

    // FR-024: light poles, trees, guide signs (AR names as in the approved prototype).
    public static readonly IReadOnlyList<(string Ar, string En, string AssetPrefix)> DemoCategories =
    [
        ("أعمدة الإنارة", "Light poles", "عمود إنارة"),
        ("الأشجار", "Trees", "شجرة"),
        ("اللوحات الإرشادية", "Guide signs", "لوحة إرشادية"),
    ];

    private static readonly (string Name, double Lat, double Lng, int Weight)[] Cities =
    [
        ("الرياض", 24.7136, 46.6753, 30), ("جدة", 21.5292, 39.1960, 18), ("مكة المكرمة", 21.3891, 39.8579, 8),
        ("المدينة المنورة", 24.5247, 39.5692, 7), ("الدمام", 26.4207, 50.0888, 8), ("الخبر", 26.2172, 50.1971, 4),
        ("الطائف", 21.2703, 40.4158, 4), ("أبها", 18.2164, 42.5053, 3), ("تبوك", 28.3835, 36.5662, 3),
        ("حائل", 27.5114, 41.7208, 2), ("بريدة", 26.3260, 43.9750, 3), ("جازان", 16.8892, 42.5511, 2),
        ("نجران", 17.5656, 44.2289, 2), ("الهفوف", 25.3833, 49.5867, 3), ("الجبيل", 27.0046, 49.6460, 2),
        ("ينبع", 24.0890, 38.0618, 1),
    ];

    private const int BatchSize = 1000;

    public async Task RunAsync(int assets, int extraUsers, TextWriter output)
    {
        var watch = Stopwatch.StartNew();
        var now = time.GetUtcNow().UtcDateTime;

        var categoryIds = await EnsureCategoriesAsync(now, output);
        await EnsureDemoUserAsync("admin", "مسؤول تجريبي", Roles.Admin, now, output);
        await EnsureDemoUserAsync("viewer", "مستخدم عرض تجريبي", Roles.Viewer, now, output);
        if (extraUsers > 0)
        {
            await AddVolumeUsersAsync(extraUsers, now);
            output.WriteLine($"Added {extraUsers} volume accounts (random passwords, not printed; for measurements only).");
        }

        var archived = assets / ArchivedPerActive;
        await AddAssetsAsync(categoryIds, assets, archived, now);
        output.WriteLine($"Added {assets} active and {archived} archived sample assets in {watch.Elapsed.TotalSeconds:F1} s.");
    }

    private async Task<List<int>> EnsureCategoriesAsync(DateTime now, TextWriter output)
    {
        var ids = new List<int>();
        foreach (var (ar, en, _) in DemoCategories)
        {
            var key = en.ToUpperInvariant();
            var existing = await db.Categories.Where(c => c.NameEnKey == key).Select(c => (int?)c.Id).SingleOrDefaultAsync();
            if (existing is { } id)
            {
                ids.Add(id);
                continue;
            }

            var category = new Category { NameAr = ar, NameEn = en, NameEnKey = key, CreatedAt = now, UpdatedAt = now };
            db.Categories.Add(category);
            await db.SaveChangesAsync();
            ids.Add(category.Id);
            output.WriteLine($"Category added: {en} / {ar}");
        }

        return ids;
    }

    private async Task EnsureDemoUserAsync(string username, string fullName, string role, DateTime now, TextWriter output)
    {
        var key = username.ToUpperInvariant();
        if (await db.Users.AnyAsync(u => u.UsernameKey == key))
        {
            return;
        }

        var password = GeneratePassword();
        db.Users.Add(new User
        {
            Username = username,
            UsernameKey = key,
            FullName = fullName,
            Role = role,
            PasswordHash = passwords.Hash(password),
            CreatedAt = now,
            UpdatedAt = now,
        });
        await db.SaveChangesAsync();
        output.WriteLine($"Demo {role} account: {username} / {password}   (shown once; not stored anywhere else)");
    }

    private async Task AddVolumeUsersAsync(int count, DateTime now)
    {
        // One hash shared by all volume accounts: hashing 250 times at 220,000 iterations would only slow the seed.
        var hash = passwords.Hash(GeneratePassword());
        var start = await db.Users.CountAsync();
        for (var i = 0; i < count; i++)
        {
            var username = $"user{start + i + 1:D4}";
            db.Users.Add(new User
            {
                Username = username,
                UsernameKey = username.ToUpperInvariant(),
                FullName = $"مستخدم {start + i + 1}",
                Role = i % 10 == 0 ? Roles.Admin : Roles.Viewer,
                PasswordHash = hash,
                CreatedAt = now,
                UpdatedAt = now,
            });
        }

        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
    }

    private async Task AddAssetsAsync(IReadOnlyList<int> categoryIds, int active, int archived, DateTime now)
    {
        var total = active + archived;
        if (total == 0)
        {
            return;
        }

        var random = new Random();
        var firstNumber = await ReserveNumbersAsync(total);
        var today = RiyadhDate.Today(time);
        var totalWeight = Cities.Sum(c => c.Weight);
        var previous = db.ChangeTracker.AutoDetectChangesEnabled;
        db.ChangeTracker.AutoDetectChangesEnabled = false;
        try
        {
            for (var i = 0; i < total; i++)
            {
                var city = PickCity(random, totalWeight);
                var (lat, lng) = PointNear(random, city.Lat, city.Lng);
                var categoryIndex = random.Next(categoryIds.Count);
                var number = AssetNumberFormat.Format(firstNumber + i);
                var name = $"{DemoCategories[categoryIndex].AssetPrefix} - {city.Name} {i + 1:D4}";
                db.Assets.Add(new Asset
                {
                    Number = number,
                    Name = name,
                    CategoryId = categoryIds[categoryIndex],
                    Status = PickStatus(random),
                    Lat = decimal.Round((decimal)lat, 7),
                    Lng = decimal.Round((decimal)lng, 7),
                    RegisteredOn = today.AddDays(-random.Next(0, 3 * 365)),
                    Archived = i >= active,
                    SearchKey = SearchFold.AssetKey(number, name),
                    CreatedAt = now,
                    UpdatedAt = now,
                });

                if ((i + 1) % BatchSize == 0 || i == total - 1)
                {
                    await db.SaveChangesAsync();
                    db.ChangeTracker.Clear();
                }
            }
        }
        finally
        {
            db.ChangeTracker.AutoDetectChangesEnabled = previous;
        }
    }

    /// <summary>Reserves a block of numbers from the sequence in one call; the sequence never goes back (ADR-0008).</summary>
    private async Task<long> ReserveNumbersAsync(int count)
    {
        var first = new SqlParameter("@first", System.Data.SqlDbType.Variant) { Direction = System.Data.ParameterDirection.Output };
        await db.Database.ExecuteSqlRawAsync(
            $"EXEC sys.sp_sequence_get_range @sequence_name = N'dbo.{GeoAssetsDb.AssetNumberSequence}', @range_size = @size, @range_first_value = @first OUTPUT",
            new SqlParameter("@size", (long)count), first);
        return Convert.ToInt64(first.Value, System.Globalization.CultureInfo.InvariantCulture);
    }

    private static (string Name, double Lat, double Lng, int Weight) PickCity(Random random, int totalWeight)
    {
        var pick = random.Next(totalWeight);
        foreach (var city in Cities)
        {
            if ((pick -= city.Weight) < 0) return city;
        }

        return Cities[0];
    }

    /// <summary>A point within about 8 km of the city centre that is inside the KSA border (coastal cities: no points at sea).</summary>
    private (double Lat, double Lng) PointNear(Random random, double lat, double lng)
    {
        for (var attempt = 0; attempt < 100; attempt++)
        {
            var candidate = (lat + ((random.NextDouble() * 2) - 1) * 0.08, lng + ((random.NextDouble() * 2) - 1) * 0.08);
            if (border.Contains(candidate.Item1, candidate.Item2)) return candidate;
        }

        return (lat, lng);
    }

    private static string PickStatus(Random random) => random.Next(100) switch
    {
        < 80 => AssetStatuses.Good,
        < 95 => AssetStatuses.Maintenance,
        _ => AssetStatuses.OutOfService,
    };

    private static string GeneratePassword() =>
        RandomNumberGenerator.GetString("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", 20);
}
