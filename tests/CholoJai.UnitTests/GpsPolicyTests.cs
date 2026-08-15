using CholoJai.Domain.FleetGps;

namespace CholoJai.UnitTests;

public sealed class GpsPolicyTests
{
    private static readonly DateTimeOffset Now = new(2026, 8, 14, 8, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(0, ConnectivityState.Online)]
    [InlineData(60, ConnectivityState.Online)]
    [InlineData(61, ConnectivityState.Stale)]
    [InlineData(120, ConnectivityState.Stale)]
    [InlineData(121, ConnectivityState.Offline)]
    public void ConnectivityUsesApprovedThresholds(int ageSeconds, ConnectivityState expected)
    {
        Assert.Equal(expected, GpsPolicy.GetConnectivity(Now.AddSeconds(-ageSeconds), Now));
    }

    [Fact]
    public void InvalidCoordinatesAreRejected()
    {
        var errors = GpsPolicy.Validate(91, 181, -1, 360);
        Assert.Equal(4, errors.Count);
    }
}

