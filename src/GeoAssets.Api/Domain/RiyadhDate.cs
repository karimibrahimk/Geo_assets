namespace GeoAssets.Api.Domain;

/// <summary>Registration date = the calendar date in Asia/Riyadh (P-11, FR-018).</summary>
public static class RiyadhDate
{
    private static readonly TimeZoneInfo Riyadh = TimeZoneInfo.FindSystemTimeZoneById("Asia/Riyadh");

    public static DateOnly Today(TimeProvider time) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(time.GetUtcNow(), Riyadh).DateTime);
}
