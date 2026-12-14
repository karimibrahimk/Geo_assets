using System.Text.Json;
using System.Text.Json.Nodes;
using GeoAssets.Api.Domain;

namespace GeoAssets.Tests.Unit;

/// <summary>P-14: the server reads every value of shared/rules.json, unchanged. The client has the same test (rules.test.ts).</summary>
public class RulesParityTests
{
    private static readonly string FilePath = Rules.DefaultPath;

    [Fact]
    public void Server_reads_every_value_of_the_shared_rules_file()
    {
        var loaded = Rules.Load(FilePath);

        var fromFile = JsonNode.Parse(File.ReadAllText(FilePath));
        var asRead = JsonSerializer.SerializeToNode(loaded, Rules.JsonOptions);
        Assert.True(JsonNode.DeepEquals(fromFile, asRead), $"Read: {asRead}\nFile: {fromFile}");
    }

    [Fact]
    public void Unknown_key_in_rules_file_fails_the_load()
    {
        var path = Path.GetTempFileName();
        try
        {
            var node = JsonNode.Parse(File.ReadAllText(FilePath))!.AsObject();
            node["unexpected"] = 1;
            File.WriteAllText(path, node.ToJsonString());

            Assert.Throws<JsonException>(() => Rules.Load(path));
        }
        finally
        {
            File.Delete(path);
        }
    }
}
