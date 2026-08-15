namespace CholoJai.Worker;

public sealed partial class Worker(ILogger<Worker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            LogWorkerHeartbeat(logger, DateTimeOffset.UtcNow);
            await Task.Delay(1000, stoppingToken);
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Worker heartbeat at {TimestampUtc}")]
    private static partial void LogWorkerHeartbeat(ILogger logger, DateTimeOffset timestampUtc);
}
