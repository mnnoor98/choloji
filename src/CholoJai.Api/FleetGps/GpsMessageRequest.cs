namespace CholoJai.Api.FleetGps;

public sealed record GpsMessageRequest(
    int SchemaVersion,
    Guid MessageId,
    string DeviceId,
    double Latitude,
    double Longitude,
    double? SpeedKph,
    double? HeadingDegrees,
    bool? IgnitionOn,
    DateTimeOffset DeviceTimestampUtc,
    long? SequenceNumber);

