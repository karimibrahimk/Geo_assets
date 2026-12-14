namespace GeoAssets.Api.Endpoints;

public static class HealthEndpoints
{
    /// <summary><c>GET /api/health</c>: the process is up (T-01). Anonymous; returns no data.</summary>
    public static void MapHealth(this RouteGroupBuilder api) =>
        api.MapGet("/health", () => Results.Ok(new { status = "ok" }));
}
