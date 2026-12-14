using System.Text.Json;
using GeoAssets.Api.Auth;
using GeoAssets.Api.Domain;
using Microsoft.Extensions.Time.Testing;

namespace GeoAssets.Tests.Unit;

public class DomainTests
{
    private static readonly string SharedDir = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "shared"));

    private static readonly Lazy<KsaBorder> Border = new(() => KsaBorder.Load(KsaBorder.DefaultPath));

    public static TheoryData<string, string> FoldCases()
    {
        var data = new TheoryData<string, string>();
        using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(SharedDir, "fold-cases.json")));
        foreach (var c in doc.RootElement.GetProperty("cases").EnumerateArray())
        {
            data.Add(c.GetProperty("input").GetString()!, c.GetProperty("output").GetString()!);
        }

        return data;
    }

    [Theory]
    [MemberData(nameof(FoldCases))]
    public void Fold_matches_the_shared_vectors(string input, string expected) =>
        Assert.Equal(expected, SearchFold.Fold(input));

    public static TheoryData<string, double, double, bool> KsaPoints()
    {
        var data = new TheoryData<string, double, double, bool>();
        using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(SharedDir, "ksa-points.json")));
        foreach (var p in doc.RootElement.GetProperty("points").EnumerateArray())
        {
            data.Add(p.GetProperty("name").GetString()!, p.GetProperty("lat").GetDouble(), p.GetProperty("lng").GetDouble(), p.GetProperty("inside").GetBoolean());
        }

        return data;
    }

    [Theory]
    [MemberData(nameof(KsaPoints))]
    public void Ksa_border_matches_the_adr_0006_points(string name, double lat, double lng, bool inside) =>
        Assert.True(Border.Value.Contains(lat, lng) == inside, $"{name}: expected inside={inside}");

    [Theory]
    [InlineData(1, "A-000001")]
    [InlineData(123, "A-000123")]
    [InlineData(999_999, "A-999999")]
    [InlineData(1_000_000, "A-1000000")]
    public void Asset_number_format(long value, string expected) => Assert.Equal(expected, AssetNumberFormat.Format(value));

    [Theory]
    [InlineData("2026-12-14T20:59:00Z", "2026-12-14")] // 23:59 Riyadh
    [InlineData("2026-12-14T21:01:00Z", "2026-12-15")] // 00:01 Riyadh, next day
    public void Registration_date_is_the_riyadh_date(string utc, string expected)
    {
        var time = new FakeTimeProvider(DateTimeOffset.Parse(utc, System.Globalization.CultureInfo.InvariantCulture));
        Assert.Equal(DateOnly.Parse(expected, System.Globalization.CultureInfo.InvariantCulture), RiyadhDate.Today(time));
    }

    [Fact]
    public void Password_hash_is_pbkdf2_sha512_with_220000_iterations_and_verifies()
    {
        var passwords = new Passwords();
        var hash = passwords.Hash("a long pass phrase 123");
        var bytes = Convert.FromBase64String(hash);

        // Identity V3 format: 0x01 | PRF (uint32 BE) | iterations (uint32 BE) | …; PRF 2 = HMAC-SHA512.
        Assert.Equal(0x01, bytes[0]);
        Assert.Equal(2u, System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(bytes.AsSpan(1)));
        Assert.Equal(220_000u, System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(bytes.AsSpan(5)));
        Assert.True(passwords.Verify(hash, "a long pass phrase 123"));
        Assert.False(passwords.Verify(hash, "a long pass phrase 123 "));
    }
}
