namespace GeoAssets.Api.Errors;

/// <summary>A refusal by a business rule or validation (tech spec P-08). Mapped to ProblemDetails by <see cref="GlobalExceptionHandler"/>.</summary>
public sealed class DomainException(int status, string code, IReadOnlyList<FieldError>? errors = null)
    : Exception(code)
{
    public int Status { get; } = status;
    public string Code { get; } = code;
    public IReadOnlyList<FieldError> Errors { get; } = errors ?? [];
}

/// <summary>One field error: <c>{field, code, params}</c> (P-02, P-08).</summary>
public sealed record FieldError(string Field, string Code, IReadOnlyDictionary<string, object>? Params = null);
