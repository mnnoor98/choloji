using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Data;
using System.Security.Claims;

namespace CholoJai.Api.PassengerDirectory;

public static class PassengerDirectoryEndpoints
{
    public static IEndpointRouteBuilder MapPassengerDirectoryEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/v1/passenger/vehicles/nearby", NearbyAsync)
            .RequireAuthorization(policy => policy.RequireRole("Passenger"));
        endpoints.MapGet("/api/v1/passenger/vehicles/{vehicleId:guid}", DetailAsync)
            .RequireAuthorization(policy => policy.RequireRole("Passenger"));
        endpoints.MapPost("/api/v1/passenger/vehicles/{vehicleId:guid}/contact-reveals", RevealContactAsync)
            .RequireAuthorization(policy => policy.RequireRole("Passenger"));
        return endpoints;
    }

    private static async Task<IResult> DetailAsync(Guid vehicleId, CholoJaiDbContext database, CancellationToken cancellationToken)
    {
        var detail = await FindEligibleDetailAsync(vehicleId, database, cancellationToken);
        return detail is null
            ? Results.NotFound(new { code = "VEHICLE_NOT_AVAILABLE" })
            : Results.Ok(new
            {
                data = new
                {
                    detail.VehicleId, detail.RegistrationDisplay, detail.VehicleType,
                    driver = new { detail.DriverId, detail.DriverDisplayName, verified = true },
                    location = new { detail.Latitude, detail.Longitude, detail.ReceivedTimestampUtc }
                }
            });
    }

    private static async Task<IResult> RevealContactAsync(
        Guid vehicleId,
        ContactRevealRequest request,
        HttpRequest httpRequest,
        HttpResponse httpResponse,
        ClaimsPrincipal principal,
        CholoJaiDbContext database,
        IOptions<ContactRevealOptions> options,
        CancellationToken cancellationToken)
    {
        httpResponse.Headers.CacheControl = "no-store";
        if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var passengerId))
            return Results.Unauthorized();
        var idempotencyKey = httpRequest.Headers["Idempotency-Key"].ToString();
        if (string.IsNullOrWhiteSpace(idempotencyKey) || idempotencyKey.Length > 100)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["Idempotency-Key"] = ["IDEMPOTENCY_KEY_REQUIRED"] });

        var now = DateTimeOffset.UtcNow;
        var businessDate = BangladeshBusinessDate(now);
        await using var transaction = await database.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
        await database.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock(hashtextextended({passengerId.ToString()}, 0))", cancellationToken);

        var previous = await database.ContactRevealAttempts
            .SingleOrDefaultAsync(x => x.PassengerUserId == passengerId && x.IdempotencyKey == idempotencyKey, cancellationToken);
        if (previous is not null)
        {
            if (previous.VehicleId != vehicleId || previous.DriverId != request.DriverId)
                return Results.Conflict(new { code = "IDEMPOTENCY_KEY_REUSED" });
            var previousDetail = await FindEligibleDetailAsync(vehicleId, database, cancellationToken);
            if (!previous.Allowed || previousDetail is null || previousDetail.DriverId != request.DriverId)
                return RevealDenied(previous.ReasonCode);
            var remaining = await RemainingQuotaAsync(passengerId, businessDate, options.Value.DailyUniqueDriverLimit, database, cancellationToken);
            return RevealAllowed(previousDetail, remaining, QuotaResetUtc(businessDate));
        }

        var userActive = await database.Users.AnyAsync(x => x.Id == passengerId && x.Status == "Active" && x.MobileVerifiedAtUtc <= now, cancellationToken);
        var detail = await FindEligibleDetailAsync(vehicleId, database, cancellationToken);
        var reason = !request.ConsentConfirmed ? "CONSENT_REQUIRED"
            : !userActive ? "ACCOUNT_NOT_ACTIVE"
            : detail is null ? "VEHICLE_NOT_AVAILABLE"
            : detail.DriverId != request.DriverId ? "DRIVER_ASSIGNMENT_CHANGED"
            : null;

        var used = await database.ContactRevealAttempts
            .Where(x => x.PassengerUserId == passengerId && x.BusinessDate == businessDate && x.Allowed)
            .Select(x => x.DriverId).Distinct().CountAsync(cancellationToken);
        var previouslyRevealed = await database.ContactRevealAttempts.AnyAsync(
            x => x.PassengerUserId == passengerId && x.DriverId == request.DriverId && x.BusinessDate == businessDate && x.Allowed,
            cancellationToken);
        if (reason is null && !previouslyRevealed && used >= options.Value.DailyUniqueDriverLimit) reason = "DAILY_QUOTA_EXCEEDED";

        var allowed = reason is null;
        database.ContactRevealAttempts.Add(new ContactRevealAttemptRecord
        {
            Id = Guid.NewGuid(), PassengerUserId = passengerId, VehicleId = vehicleId, DriverId = request.DriverId,
            BusinessDate = businessDate, IdempotencyKey = idempotencyKey, Allowed = allowed,
            ReasonCode = reason ?? "ALLOWED", ConsentVersion = options.Value.ConsentVersion, OccurredAtUtc = now,
            IpAddress = httpRequest.HttpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = httpRequest.Headers.UserAgent.ToString() is { Length: > 300 } agent ? agent[..300] : httpRequest.Headers.UserAgent.ToString()
        });
        await database.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        if (!allowed || detail is null) return RevealDenied(reason!);
        var remainingAfter = Math.Max(0, options.Value.DailyUniqueDriverLimit - used - (previouslyRevealed ? 0 : 1));
        return RevealAllowed(detail, remainingAfter, QuotaResetUtc(businessDate));
    }

    private static async Task<IResult> NearbyAsync(double latitude, double longitude, double? radiusMeters, CholoJaiDbContext database, CancellationToken cancellationToken)
    {
        if (latitude is < -90 or > 90 || longitude is < -180 or > 180) return Results.ValidationProblem(new Dictionary<string, string[]> { ["position"] = ["COORDINATES_OUT_OF_RANGE"] });
        var radius = Math.Clamp(radiusMeters ?? 5_000, 100, 20_000);
        var onlineCutoff = DateTimeOffset.UtcNow.AddSeconds(-60);

        // Position is stored as PostGIS geography. Explicitly casting it to geometry
        // before ST_X/ST_Y avoids PostgreSQL trying to call those functions on geography.
        var rows = await database.Database.SqlQuery<NearbyVehicleRow>($"""
            SELECT v.id AS id,
                   v.registration_display AS registration_display,
                   v.vehicle_type AS vehicle_type,
                   ST_Y(l.position::geometry) AS latitude,
                   ST_X(l.position::geometry) AS longitude,
                   ST_Distance(l.position, ST_SetSRID(ST_MakePoint({longitude}, {latitude}), 4326)::geography) AS distance_meters,
                   l.received_timestamp_utc AS received_timestamp_utc
            FROM fleet.vehicle_latest_locations AS l
            JOIN fleet.vehicles AS v ON v.id = l.vehicle_id
            WHERE l.received_timestamp_utc >= {onlineCutoff}
              AND v.vehicle_approved AND v.owner_approved AND v.driver_approved
              AND v.critical_documents_valid AND v.available AND v.subscription_eligible
              AND NOT v.public_visibility_suspended
              AND ST_DWithin(l.position, ST_SetSRID(ST_MakePoint({longitude}, {latitude}), 4326)::geography, {radius})
            ORDER BY distance_meters
            LIMIT 50
            """)
            .ToListAsync(cancellationToken);

        var vehicles = rows.Select(row => new
        {
            row.Id,
            row.RegistrationDisplay,
            row.VehicleType,
            row.Latitude,
            row.Longitude,
            row.DistanceMeters,
            row.ReceivedTimestampUtc
        }).ToArray();

        return Results.Ok(new { data = vehicles, meta = new { radiusMeters = radius, count = vehicles.Length } });
    }

    private sealed record NearbyVehicleRow(
        Guid Id,
        string RegistrationDisplay,
        string VehicleType,
        double Latitude,
        double Longitude,
        double DistanceMeters,
        DateTimeOffset ReceivedTimestampUtc);

    private static async Task<VehicleDetailRow?> FindEligibleDetailAsync(Guid vehicleId, CholoJaiDbContext database, CancellationToken cancellationToken)
    {
        var onlineCutoff = DateTimeOffset.UtcNow.AddSeconds(-60);
        var rows = await database.Database.SqlQuery<VehicleDetailRow>($"""
            SELECT v.id AS vehicle_id,
                   v.registration_display AS registration_display,
                   v.vehicle_type AS vehicle_type,
                   d.id AS driver_id,
                   d.display_name AS driver_display_name,
                   d.mobile_e164 AS driver_mobile_e164,
                   ST_Y(l.position::geometry) AS latitude,
                   ST_X(l.position::geometry) AS longitude,
                   l.received_timestamp_utc AS received_timestamp_utc
            FROM fleet.vehicles AS v
            JOIN fleet.vehicle_latest_locations AS l ON l.vehicle_id = v.id
            JOIN fleet.driver_assignments AS a ON a.vehicle_id = v.id AND a.effective_to_utc IS NULL
            JOIN identity.driver_profiles AS d ON d.id = a.driver_id AND d.verified
            WHERE v.id = {vehicleId}
              AND l.received_timestamp_utc >= {onlineCutoff}
              AND v.vehicle_approved AND v.owner_approved AND v.driver_approved
              AND v.critical_documents_valid AND v.available AND v.subscription_eligible
              AND NOT v.public_visibility_suspended
            LIMIT 1
            """).ToListAsync(cancellationToken);
        return rows.SingleOrDefault();
    }

    private static async Task<int> RemainingQuotaAsync(Guid passengerId, DateOnly date, int limit, CholoJaiDbContext database, CancellationToken cancellationToken)
    {
        var used = await database.ContactRevealAttempts.Where(x => x.PassengerUserId == passengerId && x.BusinessDate == date && x.Allowed)
            .Select(x => x.DriverId).Distinct().CountAsync(cancellationToken);
        return Math.Max(0, limit - used);
    }

    private static IResult RevealAllowed(VehicleDetailRow detail, int remaining, DateTimeOffset resetAtUtc) => Results.Ok(new
    {
        data = new { detail.DriverId, detail.VehicleId, phoneNumber = detail.DriverMobileE164, remainingUniqueRevealsToday = remaining, quotaResetsAtUtc = resetAtUtc }
    });

    private static IResult RevealDenied(string code) => Results.Problem(
        statusCode: code == "DAILY_QUOTA_EXCEEDED" ? 429 : 409, title: code, detail: "Contact access is not available.", extensions: new Dictionary<string, object?> { ["code"] = code });

    private static DateOnly BangladeshBusinessDate(DateTimeOffset now) => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(now, BangladeshTimeZone()).DateTime);
    private static DateTimeOffset QuotaResetUtc(DateOnly date) => new DateTimeOffset(date.AddDays(1).ToDateTime(TimeOnly.MinValue), BangladeshTimeZone().GetUtcOffset(date.ToDateTime(TimeOnly.MinValue))).ToUniversalTime();
    private static TimeZoneInfo BangladeshTimeZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Asia/Dhaka"); }
        catch (TimeZoneNotFoundException) { return TimeZoneInfo.FindSystemTimeZoneById("Bangladesh Standard Time"); }
    }

    private sealed record VehicleDetailRow(Guid VehicleId, string RegistrationDisplay, string VehicleType, Guid DriverId, string DriverDisplayName, string DriverMobileE164, double Latitude, double Longitude, DateTimeOffset ReceivedTimestampUtc);
    private sealed record ContactRevealRequest(Guid DriverId, bool ConsentConfirmed);
}
