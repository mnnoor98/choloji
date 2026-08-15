namespace CholoJai.Domain.FleetGps;

public static class GpsPolicy
{
    public static ConnectivityState GetConnectivity(DateTimeOffset? receivedAtUtc, DateTimeOffset nowUtc)
    {
        if (receivedAtUtc is null) return ConnectivityState.Unknown;

        var age = nowUtc - receivedAtUtc.Value;
        if (age <= TimeSpan.FromSeconds(60)) return ConnectivityState.Online;
        return age <= TimeSpan.FromSeconds(120) ? ConnectivityState.Stale : ConnectivityState.Offline;
    }

    public static IReadOnlyList<string> Validate(double latitude, double longitude, double? speedKph, double? headingDegrees)
    {
        var errors = new List<string>();
        if (latitude is < -90 or > 90) errors.Add("LATITUDE_OUT_OF_RANGE");
        if (longitude is < -180 or > 180) errors.Add("LONGITUDE_OUT_OF_RANGE");
        if (speedKph is < 0 or > 400) errors.Add("SPEED_OUT_OF_RANGE");
        if (headingDegrees is < 0 or >= 360) errors.Add("HEADING_OUT_OF_RANGE");
        return errors;
    }
}

