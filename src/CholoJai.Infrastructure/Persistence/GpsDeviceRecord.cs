namespace CholoJai.Infrastructure.Persistence;

public sealed class GpsDeviceRecord
{
    public required string DeviceId { get; set; }
    public Guid VehicleId { get; set; }
    public bool Active { get; set; }
    public DateTimeOffset? LastCommunicationAtUtc { get; set; }
}

