using Microsoft.AspNetCore.Mvc;

namespace GeoAssets.Api.Errors;

/// <summary>Error codes of tech spec P-08. The UI turns each code into AR/EN text.</summary>
public static class ErrorCodes
{
    public const string Validation = "VALIDATION";
    public const string NotFound = "NOT_FOUND";
    public const string ServerError = "SERVER_ERROR";
}

public static class Problems
{
    public static ProblemDetails Create(int status, string code) => new()
    {
        Status = status,
        Title = code,
        Extensions = { ["code"] = code },
    };

    /// <summary>Adds <c>traceId</c> to every ProblemDetails, including the framework's own (404, 405, …).</summary>
    public static void AddTraceId(ProblemDetailsContext context)
    {
        context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
        if (!context.ProblemDetails.Extensions.ContainsKey("code"))
        {
            context.ProblemDetails.Extensions["code"] = context.ProblemDetails.Status switch
            {
                StatusCodes.Status404NotFound => ErrorCodes.NotFound,
                StatusCodes.Status500InternalServerError => ErrorCodes.ServerError,
                _ => context.ProblemDetails.Title ?? ErrorCodes.ServerError,
            };
        }

        // Never expose exception details (P-08), even in Development.
        context.ProblemDetails.Detail = null;
        context.ProblemDetails.Extensions.Remove("exception");
    }
}
