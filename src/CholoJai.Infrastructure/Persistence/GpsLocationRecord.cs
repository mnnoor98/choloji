using NetTopologySuite.Geometries;

namespace CholoJai.Infrastructure.Persistence;

public sealed class GpsLocationRecord
{
    public Guid Id { get; set; }
    public Guid MessageId { get; set; }
    public Guid VehicleId { get; set; }
    public required string DeviceId { get; set; }
    public required Point Position { get; set; }
    public double? SpeedKph { get; set; }
    public double? HeadingDegrees { get; set; }
    public bool? IgnitionOn { get; set; }
    public DateTimeOffset DeviceTimestampUtc { get; set; }
    public DateTimeOffset ReceivedTimestampUtc { get; set; }
    public long? SequenceNumber { get; set; }
}

