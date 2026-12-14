#if TEST_ENDPOINTS
using GeoAssets.Api.Data;

namespace GeoAssets.Api.Testing;

/// <summary>
/// Test-only routes (tech spec P-13). Compiled only in Debug (TEST_ENDPOINTS) and mapped only in the "Testing"
/// environment, so the Release build does not contain them (checked in T-32).
/// </summary>
public static class TestEndpoints
{
    public sealed record UserSeed(string Username, string Role, bool Active = true, string? Password = null, string? FullName = null);

    public sealed record CategorySeed(string NameAr, string NameEn);

    public sealed record AssetSeed(int CategoryId, decimal Lat, decimal Lng, string? Name = null, string? Status = null,
        bool Archived = false, DateOnly? RegisteredOn = null, string? Notes = null);

    public static void MapTestEndpoints(this RouteGroupBuilder api)
    {
        var test = api.MapGroup("/_test");
        test.MapGet("/throw", () =>
        {
            throw new InvalidOperationException("Forced test failure: secret-stack-marker");
        });

        test.MapPost("/users", async (UserSeed s, TestData data) =>
        {
            var u = await data.UserAsync(s.Username, s.Role, s.Active, s.Password ?? TestData.DefaultPassword, s.FullName);
            return Results.Ok(new { u.Id, u.Username, u.Role, u.Active, u.Version });
        });
        test.MapPost("/categories", async (CategorySeed s, TestData data) =>
        {
            var c = await data.CategoryAsync(s.NameAr, s.NameEn);
            return Results.Ok(new { c.Id, c.NameAr, c.NameEn, c.Version });
        });
        test.MapPost("/assets", async (AssetSeed s, TestData data) =>
        {
            var a = await data.AssetAsync(s.CategoryId, s.Lat, s.Lng, s.Name ?? "Test asset", s.Status ?? AssetStatuses.Good,
                s.Archived, s.RegisteredOn, s.Notes);
            return Results.Ok(new { a.Id, a.Number, a.Name, a.Version });
        });
    }
}
#endif
