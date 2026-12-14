using GeoAssets.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace GeoAssets.Api.Cli;

/// <summary>
/// Commands of the delivered executable (ADR-0014): <c>GeoAssets migrate</c> and <c>GeoAssets seed [--assets N] [--users N]</c>.
/// Output goes to the console; generated passwords are printed once and never logged.
/// </summary>
public static class Commands
{
    public static bool IsCommand(string[] args) => args.Length > 0 && args[0] is "migrate" or "seed";

    public static async Task<int> RunAsync(IServiceProvider services, string[] args)
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8; // Arabic category names on Windows consoles
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<GeoAssetsDb>();
        switch (args[0])
        {
            case "migrate":
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToList();
                await db.Database.MigrateAsync();
                Console.WriteLine(pending.Count == 0
                    ? "No pending migrations; the database is up to date."
                    : $"Applied {pending.Count} migration(s): {string.Join(", ", pending)}");
                return 0;

            case "seed":
                if ((await db.Database.GetPendingMigrationsAsync()).Any())
                {
                    Console.Error.WriteLine("The database has pending migrations. Run 'GeoAssets migrate' first.");
                    return 1;
                }

                if (!TryParseSeedArgs(args, out var assets, out var users, out var error))
                {
                    Console.Error.WriteLine(error);
                    return 2;
                }

                var seeder = ActivatorUtilities.CreateInstance<Seeder>(scope.ServiceProvider);
                await seeder.RunAsync(assets, users, Console.Out);
                return 0;

            default:
                return 2;
        }
    }

    internal static bool TryParseSeedArgs(string[] args, out int assets, out int users, out string? error)
    {
        assets = Seeder.DefaultAssets;
        users = 0;
        error = null;
        for (var i = 1; i < args.Length; i++)
        {
            if (args[i] is "--assets" or "--users" && i + 1 < args.Length && int.TryParse(args[i + 1], out var n) && n >= 0)
            {
                if (args[i] == "--assets") assets = n; else users = n;
                i++;
                continue;
            }

            error = "Usage: GeoAssets seed [--assets N] [--users N]";
            return false;
        }

        return true;
    }
}
