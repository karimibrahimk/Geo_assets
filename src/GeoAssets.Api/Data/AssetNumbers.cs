using GeoAssets.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace GeoAssets.Api.Data;

/// <summary>The only access to <c>AssetNumberSeq</c> (ADR-0008, ADR-0017 "one repository method").</summary>
public static class AssetNumbers
{
    /// <summary>
    /// Takes the next number, inside the caller's transaction if there is one (P-06).
    /// Plain ADO command: SQL Server does not allow NEXT VALUE FOR inside the sub-query EF would wrap around it.
    /// </summary>
    public static async Task<string> NextAsync(GeoAssetsDb db, CancellationToken ct = default)
    {
        await db.Database.OpenConnectionAsync(ct);
        try
        {
            await using var command = db.Database.GetDbConnection().CreateCommand();
            command.CommandText = $"SELECT NEXT VALUE FOR [{GeoAssetsDb.AssetNumberSequence}]";
            command.Transaction = db.Database.CurrentTransaction?.GetDbTransaction();
            var value = Convert.ToInt64(await command.ExecuteScalarAsync(ct), System.Globalization.CultureInfo.InvariantCulture);
            return AssetNumberFormat.Format(value);
        }
        finally
        {
            await db.Database.CloseConnectionAsync();
        }
    }
}
