using System.Text.Json;
using NetTopologySuite.Features;
using NetTopologySuite.Geometries;
using NetTopologySuite.Geometries.Prepared;
using NetTopologySuite.IO.Converters;

namespace GeoAssets.Api.Domain;

/// <summary>
/// "Inside KSA" check (ADR-0006, BR-11): point in the geoBoundaries SAU ADM0 polygon as published.
/// Loaded once as a prepared geometry; a point on the border line counts as inside.
/// </summary>
public sealed class KsaBorder
{
    private readonly IPreparedGeometry _area;

    private KsaBorder(Geometry area) => _area = PreparedGeometryFactory.Prepare(area);

    public static string DefaultPath => Path.Combine(AppContext.BaseDirectory, "data", "ksa-adm0.geojson");

    public static KsaBorder Load(string path)
    {
        var options = new JsonSerializerOptions();
        options.Converters.Add(new GeoJsonConverterFactory());
        using var stream = File.OpenRead(path);
        var features = JsonSerializer.Deserialize<FeatureCollection>(stream, options)
            ?? throw new InvalidOperationException($"Border file is empty: {path}");
        var area = features.Select(f => f.Geometry).Aggregate((a, b) => a.Union(b));
        return new KsaBorder(area);
    }

    public Envelope Bounds => _area.Geometry.EnvelopeInternal;

    public bool Contains(double lat, double lng) => _area.Covers(new Point(lng, lat));
}
