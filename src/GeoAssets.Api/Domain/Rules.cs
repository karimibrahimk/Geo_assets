using System.Text.Json;

namespace GeoAssets.Api.Domain;

/// <summary>Field limits and patterns from shared/rules.json (tech spec P-02, P-14). Never hard-coded elsewhere.</summary>
public sealed record Rules(
    Rules.TextRule Username,
    Rules.TextRule FullName,
    Rules.TextRule Password,
    Rules.TextRule CategoryName,
    Rules.TextRule AssetName,
    Rules.TextRule Notes,
    Rules.ImageRule Image)
{
    public sealed record TextRule(int Min, int Max, string? Pattern);

    public sealed record ImageRule(long MaxBytes, IReadOnlyList<string> Types);

    public static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        UnmappedMemberHandling = System.Text.Json.Serialization.JsonUnmappedMemberHandling.Disallow,
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
    };

    public static string DefaultPath => Path.Combine(AppContext.BaseDirectory, "shared", "rules.json");

    public static Rules Load(string path)
    {
        using var stream = File.OpenRead(path);
        return JsonSerializer.Deserialize<Rules>(stream, JsonOptions)
            ?? throw new InvalidOperationException($"Rules file is empty: {path}");
    }
}
