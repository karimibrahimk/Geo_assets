using Microsoft.EntityFrameworkCore.Design;

namespace GeoAssets.Api.Data;

/// <summary>Used only by <c>dotnet ef migrations add</c>; the app gets its connection string from configuration.</summary>
internal sealed class DesignTimeDbFactory : IDesignTimeDbContextFactory<GeoAssetsDb>
{
    public GeoAssetsDb CreateDbContext(string[] args)
    {
        var options = new Microsoft.EntityFrameworkCore.DbContextOptionsBuilder<GeoAssetsDb>();
        GeoAssetsDb.Configure(options, @"Server=(localdb)\MSSQLLocalDB;Database=GeoAssets_Design;Trusted_Connection=True");
        return new GeoAssetsDb(options.Options);
    }
}
