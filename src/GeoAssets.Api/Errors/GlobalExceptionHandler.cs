using GeoAssets.Api.Logging;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace GeoAssets.Api.Errors;

/// <summary>
/// The one place that turns exceptions into RFC 9457 ProblemDetails with <c>code</c> and <c>traceId</c> (tech spec P-08).
/// Unknown errors return 500 SERVER_ERROR: the stack is logged, never returned.
/// </summary>
internal sealed class GlobalExceptionHandler(IProblemDetailsService problems, ILogger<GlobalExceptionHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken ct)
    {
        ProblemDetails problem;
        if (exception is DomainException domain)
        {
            problem = Problems.Create(domain.Status, domain.Code);
            if (domain.Errors.Count > 0)
            {
                problem.Extensions["errors"] = domain.Errors;
            }
        }
        else
        {
            logger.LogError(LogEvents.UnhandledError, exception, "Unhandled error, traceId {TraceId}", http.TraceIdentifier);
            problem = Problems.Create(StatusCodes.Status500InternalServerError, ErrorCodes.ServerError);
        }

        http.Response.StatusCode = problem.Status!.Value;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            ProblemDetails = problem,
            Exception = exception,
        });
    }
}
