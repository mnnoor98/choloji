using CholoJai.Domain.FleetGps;
using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CholoJai.Api.Admin;

public static class AdminFleetEndpoints
{
    public static IEndpointRouteBuilder MapAdminFleetEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1/admin/fleet").WithTags("Admin Fleet");
        group.MapGet("/snapshot", GetSnapshotAsync).WithName("GetAdminFleetSnapshot");
        return endpoints;
    }

    private static async Task<IResult> GetSnapshotAsync(
        CholoJaiDbContext database,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var vehicles = await database.Vehicles.AsNoTracking().OrderBy(x => x.RegistrationDisplay).ToListAsync(cancellationToken);
        var devices = await database.GpsDevices.AsNoTracking().ToListAsync(cancellationToken);
        var locations = await database.VehicleLatestLocations.AsNoTracking().ToListAsync(cancellationToken);
        var assignments = await database.DriverAssignments.AsNoTracking()
            .Where(x => x.EffectiveFromUtc <= now && (x.EffectiveToUtc == null || x.EffectiveToUtc > now))
            .ToListAsync(cancellationToken);
        var driverIds = assignments.Select(x => x.DriverId).Distinct().ToArray();
        var drivers = await database.DriverProfiles.AsNoTracking().Where(x => driverIds.Contains(x.Id)).ToListAsync(cancellationToken);

        var deviceByVehicle = devices.ToDictionary(x => x.VehicleId);
        var locationByVehicle = locations.ToDictionary(x => x.VehicleId);
        var assignmentByVehicle = assignments.GroupBy(x => x.VehicleId).ToDictionary(x => x.Key, x => x.OrderByDescending(a => a.EffectiveFromUtc).First());
        var driverById = drivers.ToDictionary(x => x.Id);

        var result = vehicles.Select(vehicle =>
        {
            deviceByVehicle.TryGetValue(vehicle.Id, out var device);
            locationByVehicle.TryGetValue(vehicle.Id, out var location);
            assignmentByVehicle.TryGetValue(vehicle.Id, out var assignment);
            var driver = assignment is null ? null : driverById.GetValueOrDefault(assignment.DriverId);
            var connectivity = device is null
                ? "NoDevice"
                : GpsPolicy.GetConnectivity(location?.ReceivedTimestampUtc ?? device.LastCommunicationAtUtc, now).ToString();

            return new AdminFleetVehicleResponse(
                vehicle.Id,
                vehicle.RegistrationDisplay,
                vehicle.VehicleType,
                driver?.DisplayName,
                device?.DeviceId,
                device?.Active ?? false,
                connectivity,
                location?.ReceivedTimestampUtc,
                location?.Position.Y,
                location?.Position.X,
                location?.SpeedKph,
                location?.HeadingDegrees,
                vehicle.Available,
                vehicle.SubscriptionEligible);
        }).ToArray();

        return Results.Ok(new AdminFleetSnapshotResponse(now, result));
    }
}

public sealed record AdminFleetSnapshotResponse(DateTimeOffset GeneratedAtUtc, IReadOnlyList<AdminFleetVehicleResponse> Vehicles);

public sealed record AdminFleetVehicleResponse(
    Guid Id,
    string Registration,
    string VehicleType,
    string? DriverName,
    string? DeviceId,
    bool DeviceActive,
    string Connectivity,
    DateTimeOffset? LastSeenAtUtc,
    double? Latitude,
    double? Longitude,
    double? SpeedKph,
    double? HeadingDegrees,
    bool Available,
    bool SubscriptionActive);
