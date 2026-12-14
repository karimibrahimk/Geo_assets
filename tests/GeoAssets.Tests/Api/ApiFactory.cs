using GeoAssets.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GeoAssets.Tests.Api;

/// <summary>
/// In-process API for tests (ADR-0013, P-13): "Testing" environment, its own log folder and its own real LocalDB
/// database <c>GeoAssets_Test_{guid}</c>, created from the migrations and dropped at the end. One per test class.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _id = Guid.NewGuid().ToString("N");

    public string LogDir => Path.Combine(Path.GetTempPath(), "GeoAssets_Test_logs_" + _id);

    public string ConnectionString =>
        $@"Server=(localdb)\MSSQLLocalDB;Database=GeoAssets_Test_{_id};Trusted_Connection=True";

    /// <summary>False for a test that needs a database with pending migrations.</summary>
    protected virtual bool ApplyMigrations => true;

    public virtual async Task InitializeAsync()
    {
        await using var db = NewDb();
        if (ApplyMigrations)
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync(); // a database whose migration history is empty
        }
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        SqlConnection.ClearAllPools();
        await using var db = NewDb();
        await db.Database.EnsureDeletedAsync();
        if (Directory.Exists(LogDir))
        {
            try { Directory.Delete(LogDir, recursive: true); } catch (IOException) { /* best effort */ }
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("LOG_DIR", LogDir);
        builder.UseSetting("ConnectionStrings:Main", ConnectionString);
    }

    public GeoAssetsDb NewDb()
    {
        var options = new DbContextOptionsBuilder<GeoAssetsDb>();
        GeoAssetsDb.Configure(options, ConnectionString);
        return new GeoAssetsDb(options.Options);
    }

    /// <summary>Runs <paramref name="action"/> with services from a new request scope of the running app.</summary>
    public async Task<T> WithScopeAsync<T>(Func<IServiceProvider, Task<T>> action)
    {
        await using var scope = Services.CreateAsyncScope();
        return await action(scope.ServiceProvider);
    }

    /// <summary>All log lines written so far (the file sink is read while it is still open).</summary>
    public string ReadLogs()
    {
        if (!Directory.Exists(LogDir))
        {
            return string.Empty;
        }

        return string.Concat(Directory.GetFiles(LogDir).Select(f =>
        {
            using var stream = new FileStream(f, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            using var reader = new StreamReader(stream);
            return reader.ReadToEnd();
        }));
    }
}
