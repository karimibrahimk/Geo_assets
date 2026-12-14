namespace GeoAssets.Api.Domain;

/// <summary>ADR-0008: <c>A-</c> + at least 6 digits; the width grows after 999,999.</summary>
public static class AssetNumberFormat
{
    public static string Format(long value)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(value, 1);
        return "A-" + value.ToString("D6", System.Globalization.CultureInfo.InvariantCulture);
    }
}
