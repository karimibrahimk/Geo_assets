using GeoAssets.Api.Data;
using GeoAssets.Api.Testing;
using GeoAssets.Tests.Api;
using Microsoft.Extensions.DependencyInjection;

namespace GeoAssets.Tests.Builders;

/// <summary>
/// Test-data builders (P-13): <c>Given.Admin()</c>, <c>Given.Category()</c>, <c>Given.Asset(lat, lng, …)</c>.
/// They write straight to the test database, so a feature's tests never need another feature's screens.
/// </summary>
public static class Given
{
    private static int _counter;

    public static string Unique(string prefix) => $"{prefix}{Interlocked.Increment(ref _counter):D4}";

    public static Task<User> Admin(ApiFactory api, string? username = null, bool active = true) =>
        With(api, d => d.UserAsync(username ?? Unique("admin"), Roles.Admin, active));

    public static Task<User> Viewer(ApiFactory api, string? username = null, bool active = true) =>
        With(api, d => d.UserAsync(username ?? Unique("viewer"), Roles.Viewer, active));

    public static Task<Category> Category(ApiFactory api, string? nameAr = null, string? nameEn = null)
    {
        var n = Unique("");
        return With(api, d => d.CategoryAsync(nameAr ?? $"فئة {n}", nameEn ?? $"Category {n}"));
    }

    /// <summary>An asset in <paramref name="categoryId"/> at a point; Riyadh by default (inside KSA).</summary>
    public static Task<Asset> Asset(ApiFactory api, int categoryId, decimal lat = 24.7136m, decimal lng = 46.6753m,
        string? name = null, string status = AssetStatuses.Good, bool archived = false, DateOnly? registeredOn = null) =>
        With(api, d => d.AssetAsync(categoryId, lat, lng, name ?? Unique("Asset "), status, archived, registeredOn));

    private static Task<T> With<T>(ApiFactory api, Func<TestData, Task<T>> build) =>
        api.WithScopeAsync(sp => build(sp.GetRequiredService<TestData>()));
}
