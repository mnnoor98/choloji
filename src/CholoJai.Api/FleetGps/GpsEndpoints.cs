using System.Text.Json;
using CholoJai.Domain.FleetGps;
using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using NetTopologySuite.Geometries;

namespace CholoJai.Api.FleetGps;

public static class GpsEndpoints
{
    private static readonly JsonSerializerOptions WebJsonOptions = new(JsonSerializerDefaults.Web);

    public static IEndpointRouteBuilder MapGpsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/gps/v1/messages", IngestAsync).DisableAntiforgery();
        return endpoints;
    }

    private static async Task<IResult> IngestAsync(
        HttpRequest request,
        CholoJaiDbContext database,
        IOptions<GpsIngestionOptions> options,
        IMemoryCache replayCache,
        CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        await request.Body.CopyToAsync(buffer, cancellationToken);
        if (buffer.Length is 0 or > 16_384) return Problem(400, "GPS_MESSAGE_REJECTED", "The payload size is invalid.");
        var body = buffer.ToArray();

        var deviceId = request.Headers["X-GPS-Device-Id"].ToString();
        var timestamp = request.Headers["X-GPS-Timestamp"].ToString();
        var nonce = request.Headers["X-GPS-Nonce"].ToString();
        var signature = request.Headers["X-GPS-Signature"].ToString();
        if (!options.Value.DeviceSecrets.TryGetValue(deviceId, out var secret)) return Problem(401, "GPS_AUTHENTICATION_FAILED", "Device authentication failed.");
        if (!long.TryParse(timestamp, out var unixSeconds)) return Problem(401, "GPS_AUTHENTICATION_FAILED", "Device authentication failed.");
        var signedAt = DateTimeOffset.FromUnixTimeSeconds(unixSeconds);
        if (Math.Abs((DateTimeOffset.UtcNow - signedAt).TotalSeconds) > options.Value.SignatureWindowSeconds) return Problem(401, "GPS_AUTHENTICATION_FAILED", "Device authentication failed.");
        var replayKey = $"gps-nonce:{deviceId}:{nonce}";
        if (string.IsNullOrWhiteSpace(nonce) || replayCache.TryGetValue(replayKey, out _)) return Problem(401, "GPS_REPLAY_REJECTED", "Device authentication failed.");
        var expected = GpsSignature.Create(secret, request.Method, request.Path, timestamp, nonce, body, deviceId);
        if (!GpsSignature.FixedTimeEquals(expected, signature)) return Problem(401, "GPS_AUTHENTICATION_FAILED", "Device authentication failed.");
        replayCache.Set(replayKey, true, TimeSpan.FromSeconds(options.Value.SignatureWindowSeconds));

        GpsMessageRequest? message;
        try { message = JsonSerializer.Deserialize<GpsMessageRequest>(body, WebJsonOptions); }
        catch (JsonException) { return Problem(400, "GPS_MESSAGE_REJECTED", "The payload is invalid."); }
        if (message is null || message.SchemaVersion != 1 || !string.Equals(message.DeviceId, deviceId, StringComparison.Ordinal)) return Problem(422, "GPS_MESSAGE_REJECTED", "The message schema or device identifier is invalid.");
        var validationErrors = GpsPolicy.Validate(message.Latitude, message.Longitude, message.SpeedKph, message.HeadingDegrees);
        if (validationErrors.Count > 0) return Results.ValidationProblem(new Dictionary<string, string[]> { ["coordinates"] = [.. validationErrors] }, statusCode: 422);

        var device = await database.GpsDevices.SingleOrDefaultAsync(x => x.DeviceId == deviceId && x.Active, cancellationToken);
        if (device is null) return Problem(403, "GPS_DEVICE_NOT_ASSIGNED", "The device is not active or assigned.");
        if (await database.GpsLocationHistory.AnyAsync(x => x.MessageId == message.MessageId, cancellationToken)) return Results.Ok(new { messageId = message.MessageId, status = "DuplicateIgnored" });

        var receivedAt = DateTimeOffset.UtcNow;
        var point = new Point(message.Longitude, message.Latitude) { SRID = 4326 };
        database.GpsLocationHistory.Add(new GpsLocationRecord { Id = Guid.NewGuid(), MessageId = message.MessageId, VehicleId = device.VehicleId, DeviceId = deviceId, Position = point, SpeedKph = message.SpeedKph, HeadingDegrees = message.HeadingDegrees, IgnitionOn = message.IgnitionOn, DeviceTimestampUtc = message.DeviceTimestampUtc, ReceivedTimestampUtc = receivedAt, SequenceNumber = message.SequenceNumber });

        var latest = await database.VehicleLatestLocations.SingleOrDefaultAsync(x => x.VehicleId == device.VehicleId, cancellationToken);
        var replacesLatest = latest is null || IsNewer(message, latest);
        if (latest is null)
        {
            database.VehicleLatestLocations.Add(new VehicleLatestLocationRecord { VehicleId = device.VehicleId, DeviceId = deviceId, MessageId = message.MessageId, Position = point, SpeedKph = message.SpeedKph, HeadingDegrees = message.HeadingDegrees, IgnitionOn = message.IgnitionOn, DeviceTimestampUtc = message.DeviceTimestampUtc, ReceivedTimestampUtc = receivedAt, SequenceNumber = message.SequenceNumber });
        }
        else if (replacesLatest)
        {
            latest.DeviceId = deviceId; latest.MessageId = message.MessageId; latest.Position = point; latest.SpeedKph = message.SpeedKph; latest.HeadingDegrees = message.HeadingDegrees; latest.IgnitionOn = message.IgnitionOn; latest.DeviceTimestampUtc = message.DeviceTimestampUtc; latest.ReceivedTimestampUtc = receivedAt; latest.SequenceNumber = message.SequenceNumber;
        }

        device.LastCommunicationAtUtc = receivedAt;
        await database.SaveChangesAsync(cancellationToken);
        return Results.Accepted(value: new { messageId = message.MessageId, status = replacesLatest ? "Accepted" : "AcceptedHistoryOnly", serverReceivedTimestampUtc = receivedAt });
    }

    private static bool IsNewer(GpsMessageRequest message, VehicleLatestLocationRecord latest) =>
        message.SequenceNumber is not null && latest.SequenceNumber is not null
            ? message.SequenceNumber > latest.SequenceNumber
            : message.DeviceTimestampUtc > latest.DeviceTimestampUtc;

    private static IResult Problem(int status, string code, string detail) => Results.Problem(statusCode: status, title: code, detail: detail, extensions: new Dictionary<string, object?> { ["code"] = code });
}
