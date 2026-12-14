namespace GeoAssets.Api.Logging;

/// <summary>Fixed event ids per event type (ADR-0011, tech spec P-12). Ids are never reused.</summary>
public static class LogEvents
{
    // Operational 1xxx
    public static readonly EventId AppStarted = new(1000, nameof(AppStarted));
    public static readonly EventId AppStopping = new(1001, nameof(AppStopping));

    // Technical 2xxx
    public static readonly EventId UnhandledError = new(2000, nameof(UnhandledError));
}
