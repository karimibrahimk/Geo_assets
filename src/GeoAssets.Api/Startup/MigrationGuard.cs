using GeoAssets.Api.Data;
using GeoAssets.Api.Logging;
using Microsoft.EntityFrameworkCore;

namespace GeoAssets.Api.Startup;

/// <summary>The app refuses to start while migrations are pending, and logs why (ADR-0014). Runs before the server listens.</summary>
internal sealed class MigrationGuard(IServiceScopeFactory scopes, ILogger<MigrationGuard> logger) : IHostedService
{
    public async Task StartAsync(CancellationToken ct)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<GeoAssetsDb>();
        var pending = (await db.Database.GetPendingMigrationsAsync(ct)).ToList();
        if (pending.Count > 0)
        {
            logger.LogCritical(LogEvents.MigrationsPending,
                "Refusing to start: {Count} pending migration(s) {Migrations}. Run 'GeoAssets migrate' first", pending.Count, pending);
            throw new InvalidOperationException($"{pending.Count} pending migration(s). Run 'GeoAssets migrate' first.");
        }

        logger.LogInformation(LogEvents.MigrationsChecked, "Migrations checked: none pending");
    }

    public Task StopAsync(CancellationToken ct) => Task.CompletedTask;
}
