using System.Reflection;
using GeoAssets.Api.Auth;
using GeoAssets.Api.Cli;
using GeoAssets.Api.Data;
using GeoAssets.Api.Domain;
using GeoAssets.Api.Endpoints;
using GeoAssets.Api.Errors;
using GeoAssets.Api.Logging;
using GeoAssets.Api.Startup;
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
}, preserveStaticLogger: true); // each host keeps its own logger (no global state; parallel test hosts stay apart)

builder.Services.AddSingleton(Rules.Load(builder.Configuration["RULES_PATH"] ?? Rules.DefaultPath));
builder.Services.AddSingleton(KsaBorder.Load(builder.Configuration["KSA_BORDER_PATH"] ?? KsaBorder.DefaultPath));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<Passwords>();

// Database (ADR-0017): connection string from configuration (ConnectionStrings__Main), never from git outside Development.
builder.Services.AddDbContext<GeoAssetsDb>((services, options) =>
    GeoAssetsDb.Configure(options, services.GetRequiredService<IConfiguration>().GetConnectionString("Main")
        ?? throw new InvalidOperationException("ConnectionStrings:Main is not set")));
builder.Services.AddHostedService<MigrationGuard>();
#if TEST_ENDPOINTS
builder.Services.AddScoped<GeoAssets.Api.Testing.TestData>();
#endif

// Errors (P-08): one handler, ProblemDetails with code + traceId, no stack.
builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = Problems.AddTraceId);
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

var app = builder.Build();

// `GeoAssets migrate` / `GeoAssets seed …` run and exit without starting the web server (ADR-0014).
if (Commands.IsCommand(args))
{
    return await Commands.RunAsync(app.Services, args);
}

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

app.Logger.LogInformation(LogEvents.BorderLoaded, "KSA border loaded");
app.Run();
return 0;
