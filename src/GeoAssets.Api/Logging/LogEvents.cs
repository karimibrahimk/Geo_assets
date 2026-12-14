namespace GeoAssets.Api.Logging;

/// <summary>Fixed event ids per event type (ADR-0011, tech spec P-12). Ids are never reused.</summary>
public static class LogEvents
{
    // Operational 1xxx
    public static readonly EventId AppStarted = new(1000, nameof(AppStarted));
    public static readonly EventId AppStopping = new(1001, nameof(AppStopping));
    public static readonly EventId MigrationsChecked = new(1002, nameof(MigrationsChecked));
    public static readonly EventId MigrationsPending = new(1003, nameof(MigrationsPending));
    public static readonly EventId BorderLoaded = new(1004, nameof(BorderLoaded));

    // Technical 2xxx
    public static readonly EventId UnhandledError = new(2000, nameof(UnhandledError));
}
