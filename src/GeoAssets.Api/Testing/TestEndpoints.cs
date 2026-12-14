#if TEST_ENDPOINTS
namespace GeoAssets.Api.Testing;

/// <summary>
/// Test-only routes (tech spec P-13). Compiled only in Debug (TEST_ENDPOINTS) and mapped only in the "Testing"
/// environment, so the Release build does not contain them (checked in T-32).
/// </summary>
public static class TestEndpoints
{
    public static void MapTestEndpoints(this RouteGroupBuilder api)
    {
        var test = api.MapGroup("/_test");
        test.MapGet("/throw", () =>
        {
            throw new InvalidOperationException("Forced test failure: secret-stack-marker");
        });
    }
}
#endif
