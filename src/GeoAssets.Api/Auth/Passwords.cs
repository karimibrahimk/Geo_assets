using GeoAssets.Api.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace GeoAssets.Api.Auth;

/// <summary>PBKDF2-HMAC-SHA512, 220,000 iterations, through the ASP.NET Core password hasher (ADR-0007).</summary>
public sealed class Passwords
{
    public const int Iterations = 220_000;

    private readonly PasswordHasher<User> _hasher = new(Options.Create(new PasswordHasherOptions
    {
        CompatibilityMode = PasswordHasherCompatibilityMode.IdentityV3,
        IterationCount = Iterations,
    }));

    public string Hash(string password) => _hasher.HashPassword(null!, password);

    public bool Verify(string hash, string password) =>
        _hasher.VerifyHashedPassword(null!, hash, password) != PasswordVerificationResult.Failed;
}
