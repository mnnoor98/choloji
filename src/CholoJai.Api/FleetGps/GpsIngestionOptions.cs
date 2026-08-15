namespace CholoJai.Api.FleetGps;

public sealed class GpsIngestionOptions
{
    public const string SectionName = "GpsIngestion";
    public Dictionary<string, string> DeviceSecrets { get; init; } = new(StringComparer.Ordinal);
    public int SignatureWindowSeconds { get; init; } = 300;
}

