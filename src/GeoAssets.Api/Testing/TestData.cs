#if TEST_ENDPOINTS
using GeoAssets.Api.Auth;
using GeoAssets.Api.Data;
using GeoAssets.Api.Domain;

namespace GeoAssets.Api.Testing;

/// <summary>
/// Test-data builders (P-13). Used by the API tests (<c>Given.*</c>) and by the test-only seeding endpoint for E2E.
/// Writes straight to the database, never through another feature's screens. Debug build only.
/// </summary>
public sealed class TestData(GeoAssetsDb db, Passwords passwords, TimeProvider time)
{
    public const string DefaultPassword = "correct horse battery staple";

    public async Task<User> UserAsync(string username, string role = Roles.Viewer, bool active = true,
        string password = DefaultPassword, string? fullName = null)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var user = new User
        {
            Username = username,
            UsernameKey = username.Trim().ToUpperInvariant(),
            FullName = fullName ?? username,
            Role = role,
            Active = active,
            PasswordHash = passwords.Hash(password),
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    public async Task<Category> CategoryAsync(string nameAr, string nameEn)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var category = new Category
        {
            NameAr = nameAr,
            NameEn = nameEn,
            NameEnKey = nameEn.ToUpperInvariant(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Categories.Add(category);
        await db.SaveChangesAsync();
        return category;
    }

    public async Task<Asset> AssetAsync(int categoryId, decimal lat, decimal lng, string name = "Test asset",
        string status = AssetStatuses.Good, bool archived = false, DateOnly? registeredOn = null, string? notes = null)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var number = await AssetNumbers.NextAsync(db);
        var asset = new Asset
        {
            Number = number,
            Name = name,
            CategoryId = categoryId,
            Status = status,
            Lat = lat,
            Lng = lng,
            Notes = notes,
            RegisteredOn = registeredOn ?? RiyadhDate.Today(time),
            Archived = archived,
            SearchKey = SearchFold.AssetKey(number, name),
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Assets.Add(asset);
        await db.SaveChangesAsync();
        return asset;
    }
}
#endif
