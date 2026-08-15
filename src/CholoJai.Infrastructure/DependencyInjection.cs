using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CholoJai.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddCholoJaiInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("CholoJai")
            ?? throw new InvalidOperationException("ConnectionStrings:CholoJai is required.");

        services.AddDbContextPool<CholoJaiDbContext>(options =>
            options
                .UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite())
                .UseSnakeCaseNamingConvention());

        return services;
    }
}
