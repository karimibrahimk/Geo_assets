using System.Net.Http.Json;
using GeoAssets.Api.Cli;
using GeoAssets.Api.Data;
using GeoAssets.Tests.Builders;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GeoAssets.Tests.Api;

/// <summary>T-02: schema constraints (tech spec §3, ADR-0017), migrations, sequence, seed (FR-024, NFR-009).</summary>
public class DatabaseTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    private static int SqlErrorOf(DbUpdateException e) =>
        Assert.IsType<SqlException>(e.InnerException).Number;

    [Fact]
    public async Task Migrate_again_changes_nothing()
    {
        await using var db = api.NewDb();
        Assert.Empty(await db.Database.GetPendingMigrationsAsync());

        var applied = (await db.Database.GetAppliedMigrationsAsync()).ToList();
        await db.Database.MigrateAsync();

        Assert.Equal(applied, await db.Database.GetAppliedMigrationsAsync());
    }

    [Fact]
    public async Task Username_unique_in_any_letter_case_raises_2601()
    {
        var name = Given.Unique("Case.User");
        await Given.Viewer(api, name);

        var e = await Assert.ThrowsAsync<DbUpdateException>(() => Given.Viewer(api, name.ToLowerInvariant()));
        Assert.Equal(2601, SqlErrorOf(e));
    }

    [Fact]
    public async Task Category_arabic_name_is_unique_as_exact_text_english_in_any_case()
    {
        var n = Given.Unique("");
        await Given.Category(api, $"أشجار {n}", $"Palms {n}");

        // أ ≠ ا: a different Arabic letter is a different name (BR-14, binary collation).
        await Given.Category(api, $"اشجار {n}", $"Other {n}");

        var sameArabic = await Assert.ThrowsAsync<DbUpdateException>(() => Given.Category(api, $"أشجار {n}", $"Third {n}"));
        Assert.Equal(2601, SqlErrorOf(sameArabic));
        var sameEnglish = await Assert.ThrowsAsync<DbUpdateException>(() => Given.Category(api, $"جديد {n}", $"PALMS {n}"));
        Assert.Equal(2601, SqlErrorOf(sameEnglish));
    }

    [Fact]
    public async Task Asset_with_missing_category_raises_547()
    {
        var e = await Assert.ThrowsAsync<DbUpdateException>(() => Given.Asset(api, categoryId: 999_999));
        Assert.Equal(547, SqlErrorOf(e));
    }

    [Fact]
    public async Task Deleting_a_category_with_an_asset_raises_547_even_if_archived()
    {
        var category = await Given.Category(api);
        await Given.Asset(api, category.Id, archived: true);

        await using var db = api.NewDb();
        db.Categories.Remove(await db.Categories.SingleAsync(c => c.Id == category.Id));
        var e = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
        Assert.Equal(547, SqlErrorOf(e));
    }

    [Fact]
    public async Task Invalid_status_raises_547_check()
    {
        var category = await Given.Category(api);
        var e = await Assert.ThrowsAsync<DbUpdateException>(() => Given.Asset(api, category.Id, status: "BAD"));
        Assert.Equal(547, SqlErrorOf(e));
    }

    [Fact]
    public async Task Invalid_role_raises_547_check()
    {
        var e = await Assert.ThrowsAsync<DbUpdateException>(() =>
            api.WithScopeAsync(sp => sp.GetRequiredService<GeoAssets.Api.Testing.TestData>().UserAsync(Given.Unique("r"), "OWNER")));
        Assert.Equal(547, SqlErrorOf(e));
    }

    [Fact]
    public async Task Asset_numbers_come_from_the_sequence_formatted_and_increasing()
    {
        var category = await Given.Category(api);
        var first = await Given.Asset(api, category.Id);
        var second = await Given.Asset(api, category.Id);

        Assert.Matches("^A-[0-9]{6,}$", first.Number);
        Assert.True(long.Parse(second.Number[2..]) > long.Parse(first.Number[2..]));
    }

    [Fact]
    public async Task Parallel_creates_get_different_numbers()
    {
        var category = await Given.Category(api);
        var assets = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => Given.Asset(api, category.Id)));

        Assert.Equal(8, assets.Select(a => a.Number).Distinct().Count());
    }

    [Fact]
    public async Task Test_seeding_routes_create_data_in_the_testing_environment()
    {
        using var client = api.CreateClient();
        var n = Given.Unique("");
        var category = await client.PostAsJsonAsync("/api/_test/categories", new { nameAr = $"فئة اختبار {n}", nameEn = $"E2E {n}" });
        category.EnsureSuccessStatusCode();
        var categoryId = (await category.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>()).GetProperty("id").GetInt32();

        var asset = await client.PostAsJsonAsync("/api/_test/assets", new { categoryId, lat = 21.5433m, lng = 39.1728m });
        var user = await client.PostAsJsonAsync("/api/_test/users", new { username = Given.Unique("e2e"), role = Roles.Admin });

        asset.EnsureSuccessStatusCode();
        user.EnsureSuccessStatusCode();
        await using var db = api.NewDb();
        Assert.True(await db.Assets.AnyAsync(a => a.CategoryId == categoryId));
    }

    [Fact]
    public async Task Seed_creates_the_three_demo_categories_in_ar_and_en_once_plus_assets_inside_ksa()
    {
        await api.WithScopeAsync(async sp =>
        {
            var seeder = ActivatorUtilities.CreateInstance<Seeder>(sp);
            await seeder.RunAsync(assets: 40, extraUsers: 3, TextWriter.Null);
            await seeder.RunAsync(assets: 0, extraUsers: 0, TextWriter.Null); // second run: no duplicate categories or demo users
            return 0;
        });

        await using var db = api.NewDb();
        foreach (var (ar, en, _) in Seeder.DemoCategories)
        {
            Assert.Single(await db.Categories.Where(c => c.NameEn == en && c.NameAr == ar).ToListAsync());
        }

        Assert.Single(await db.Users.Where(u => u.UsernameKey == "ADMIN" && u.Role == Roles.Admin && u.Active).ToListAsync());
        Assert.Single(await db.Users.Where(u => u.UsernameKey == "VIEWER" && u.Role == Roles.Viewer).ToListAsync());

        var demoIds = await db.Categories.Where(c => Seeder.DemoCategories.Select(d => d.En).Contains(c.NameEn)).Select(c => c.Id).ToListAsync();
        var seeded = await db.Assets.Where(a => demoIds.Contains(a.CategoryId)).ToListAsync();
        Assert.Equal(40, seeded.Count(a => !a.Archived));
        Assert.Equal(2, seeded.Count(a => a.Archived));
        var border = api.Services.GetRequiredService<GeoAssets.Api.Domain.KsaBorder>();
        Assert.All(seeded, a => Assert.True(border.Contains((double)a.Lat, (double)a.Lng), $"{a.Number} at {a.Lat},{a.Lng}"));
        Assert.All(seeded, a => Assert.Equal(GeoAssets.Api.Domain.SearchFold.AssetKey(a.Number, a.Name), a.SearchKey));
    }
}

/// <summary>A database whose migrations were never applied.</summary>
public sealed class UnmigratedApiFactory : ApiFactory
{
    protected override bool ApplyMigrations => false;
}

public class MigrationGuardTests(UnmigratedApiFactory api) : IClassFixture<UnmigratedApiFactory>
{
    [Fact]
    public void App_refuses_to_start_while_migrations_are_pending()
    {
        var e = Assert.ThrowsAny<Exception>(() => api.CreateClient());
        Assert.Contains("pending migration", e.ToString());
    }
}
