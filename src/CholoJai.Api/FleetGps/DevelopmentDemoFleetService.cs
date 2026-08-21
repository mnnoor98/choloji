using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CholoJai.Api.FleetGps;

internal sealed partial class DevelopmentDemoFleetService(
    IServiceScopeFactory scopeFactory,
    IWebHostEnvironment environment,
    ILogger<DevelopmentDemoFleetService> logger) : BackgroundService
{
    private static readonly TimeSpan RefreshInterval = TimeSpan.FromSeconds(20);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var seedPath = Path.GetFullPath(Path.Combine(
            environment.ContentRootPath,
            "..", "..", "database", "003_nearby_demo_fleet.sql"));

        if (!File.Exists(seedPath))
        {
            LogSeedNotFound(logger, seedPath);
            return;
        }

        var sql = await File.ReadAllTextAsync(seedPath, stoppingToken);
        using var timer = new PeriodicTimer(RefreshInterval);

        do
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                var database = scope.ServiceProvider.GetRequiredService<CholoJaiDbContext>();
                await database.Database.ExecuteSqlRawAsync(sql, stoppingToken);
                LogFleetRefreshed(logger);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                // PostgreSQL may still be starting when the API starts. Keep retrying
                // so local development does not require a separate refresh script.
                LogRefreshFailed(logger, exception, RefreshInterval.TotalSeconds);
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    [LoggerMessage(1, LogLevel.Warning, "Demo fleet seed was not found at {SeedPath}")]
    private static partial void LogSeedNotFound(ILogger logger, string seedPath);

    [LoggerMessage(2, LogLevel.Debug, "Development demo fleet refreshed.")]
    private static partial void LogFleetRefreshed(ILogger logger);

    [LoggerMessage(3, LogLevel.Warning, "Could not refresh the development demo fleet; retrying in {Seconds} seconds.")]
    private static partial void LogRefreshFailed(ILogger logger, Exception exception, double seconds);
}
