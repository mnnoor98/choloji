using NetTopologySuite.Geometries;

namespace CholoJai.Infrastructure.Persistence;

public sealed class VehicleLatestLocationRecord
{
    public Guid VehicleId { get; set; }
    public required string DeviceId { get; set; }
    public Guid MessageId { get; set; }
    public required Point Position { get; set; }
    public double? SpeedKph { get; set; }
    public double? HeadingDegrees { get; set; }
    public bool? IgnitionOn { get; set; }
    public DateTimeOffset DeviceTimestampUtc { get; set; }
    public DateTimeOffset ReceivedTimestampUtc { get; set; }
    public long? SequenceNumber { get; set; }
}

