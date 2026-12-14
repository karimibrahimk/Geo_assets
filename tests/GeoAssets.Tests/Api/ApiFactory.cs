using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace GeoAssets.Tests.Api;

/// <summary>
/// In-process API for tests (ADR-0013, P-13): "Testing" environment, its own log folder.
/// One instance per test class (IClassFixture). The LocalDB database per class is added with the DbContext in T-02.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public string LogDir { get; } = Path.Combine(Path.GetTempPath(), "GeoAssets_Test_logs_" + Guid.NewGuid().ToString("N"));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("LOG_DIR", LogDir);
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

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing && Directory.Exists(LogDir))
        {
            try { Directory.Delete(LogDir, recursive: true); } catch (IOException) { /* best effort */ }
        }
    }
}
