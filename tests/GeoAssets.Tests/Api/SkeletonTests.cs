using System.Net;
using System.Text.Json;

namespace GeoAssets.Tests.Api;

/// <summary>T-01 verification: health route, ProblemDetails with traceId and no stack (P-08), logs (P-12).</summary>
public class SkeletonTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Health_returns_200()
    {
        var response = await _client.GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Forced_exception_returns_problem_with_traceId_and_no_stack_and_is_logged()
    {
        var response = await _client.GetAsync("/api/_test/throw");
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var json = JsonDocument.Parse(body);
        Assert.Equal("SERVER_ERROR", json.RootElement.GetProperty("code").GetString());
        var traceId = json.RootElement.GetProperty("traceId").GetString();
        Assert.False(string.IsNullOrEmpty(traceId));
        Assert.DoesNotContain("secret-stack-marker", body);
        Assert.DoesNotContain("InvalidOperationException", body);
        Assert.DoesNotContain(" at ", body);

        // The stack goes to the log, under the same traceId the user sees (ADR-0011).
        var logs = factory.ReadLogs();
        Assert.Contains("secret-stack-marker", logs);
        Assert.Contains(traceId!, logs);
        Assert.Contains("\"EventId\":{\"Id\":2000", logs);
    }

    [Fact]
    public async Task Unknown_api_route_is_404_problem_not_the_spa_page()
    {
        var response = await _client.GetAsync("/api/no-such-route");
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        using var json = JsonDocument.Parse(body);
        Assert.Equal("NOT_FOUND", json.RootElement.GetProperty("code").GetString());
        Assert.True(json.RootElement.TryGetProperty("traceId", out _));
    }
}
