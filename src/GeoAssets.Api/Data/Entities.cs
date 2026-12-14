namespace GeoAssets.Api.Data;

// Tables of tech spec §3. Sizes, keys and constraints are configured in GeoAssetsDb.

public static class Roles
{
    public const string Admin = "ADMIN";
    public const string Viewer = "VIEWER";
}

public static class AssetStatuses
{
    public const string Good = "GOOD";
    public const string Maintenance = "MAINT";
    public const string OutOfService = "OUT";

    public static readonly IReadOnlyList<string> All = [Good, Maintenance, OutOfService];
}

public sealed class User
{
    public int Id { get; set; }
    public required string Username { get; set; }
    /// <summary>Trimmed username, upper-case invariant: unique in any letter case (BR-05).</summary>
    public required string UsernameKey { get; set; }
    public required string FullName { get; set; }
    public required string Role { get; set; }
    public bool Active { get; set; } = true;
    public required string PasswordHash { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    /// <summary>Optimistic concurrency token (P-04).</summary>
    public int Version { get; set; } = 1;
}

public sealed class Session
{
    public int Id { get; set; }
    /// <summary>SHA-256 of the cookie token; the token itself is never stored (ADR-0007).</summary>
    public required byte[] TokenHash { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime LastSeenAt { get; set; }
}

public sealed class Category
{
    public int Id { get; set; }
    /// <summary>Exact text, binary collation: unique as typed (BR-14).</summary>
    public required string NameAr { get; set; }
    public required string NameEn { get; set; }
    /// <summary>English name upper-case invariant: unique in any letter case (BR-14).</summary>
    public required string NameEnKey { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int Version { get; set; } = 1;
}

public sealed class Asset
{
    public int Id { get; set; }
    /// <summary><c>A-</c> + at least 6 digits from <c>AssetNumberSeq</c> (ADR-0008).</summary>
    public required string Number { get; set; }
    public required string Name { get; set; }
    public int CategoryId { get; set; }
    public Category? Category { get; set; }
    public required string Status { get; set; }
    public decimal Lat { get; set; }
    public decimal Lng { get; set; }
    public string? Notes { get; set; }
    public string? ImageFile { get; set; }
    public string? ImageType { get; set; }
    public int? ImageBytes { get; set; }
    public DateOnly RegisteredOn { get; set; }
    public bool Archived { get; set; }
    /// <summary>fold(number + " " + name), used only for matching (ADR-0012, BR-16).</summary>
    public required string SearchKey { get; set; }
    /// <summary>Client id of the create form: a repeated submit returns the existing asset (P-06, P-09).</summary>
    public Guid? CreateRequestId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int Version { get; set; } = 1;
}
