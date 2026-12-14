using System.Reflection;
using GeoAssets.Api.Domain;
using GeoAssets.Api.Endpoints;
using GeoAssets.Api.Errors;
using GeoAssets.Api.Logging;
using Serilog;
using Serilog.Formatting.Compact;

var builder = WebApplication.CreateBuilder(args);

// Logs (ADR-0011, P-12): code logs through ILogger; Serilog writes JSON lines to LOG_DIR/app-YYYYMMDD.json, 30 days kept.
var logDir = builder.Configuration["LOG_DIR"] ?? Path.Combine(builder.Environment.ContentRootPath, "logs");
builder.Services.AddSerilog((services, log) =>
{
    log.ReadFrom.Configuration(builder.Configuration)
        .Enrich.FromLogContext()
        .WriteTo.File(new CompactJsonFormatter(), Path.Combine(logDir, "app-.json"),
            rollingInterval: RollingInterval.Day, retainedFileCountLimit: 30);
    if (builder.Environment.IsDevelopment())
    {
        log.WriteTo.Console();
    }
});

builder.Services.AddSingleton(Rules.Load(builder.Configuration["RULES_PATH"] ?? Rules.DefaultPath));

// Errors (P-08): one handler, ProblemDetails with code + traceId, no stack.
builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = Problems.AddTraceId);
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseSerilogRequestLogging();
app.UseDefaultFiles();
app.UseStaticFiles();

var api = app.MapGroup("/api");
api.MapHealth();
#if TEST_ENDPOINTS
if (app.Environment.IsEnvironment("Testing"))
{
    GeoAssets.Api.Testing.TestEndpoints.MapTestEndpoints(api);
}
#endif

// Unknown /api addresses are a 404 ProblemDetails, never the SPA page.
app.Map("/api/{**rest}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound));
app.MapFallbackToFile("index.html");

var version = Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
app.Lifetime.ApplicationStarted.Register(() =>
    app.Logger.LogInformation(LogEvents.AppStarted, "GeoAssets {Version} started", version));
app.Lifetime.ApplicationStopping.Register(() =>
    app.Logger.LogInformation(LogEvents.AppStopping, "GeoAssets {Version} stopping", version));

app.Run();
