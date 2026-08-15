using System.Text;
using CholoJai.Api.FleetGps;

namespace CholoJai.UnitTests;

public sealed class GpsSignatureTests
{
    [Fact]
    public void SignatureIsDeterministicAndUsesFixedTimeComparison()
    {
        var body = Encoding.UTF8.GetBytes("{\"messageId\":\"demo\"}");
        var signature = GpsSignature.Create("test-secret", "POST", "/gps/v1/messages", "1786698602", "nonce-1", body, "sim-device-001");

        Assert.Equal("RK2x254Pom6UBtyG65vPPc7C2n/qQ/0MoxziId9ExZI=", signature);
        Assert.True(GpsSignature.FixedTimeEquals(signature, signature));
        Assert.False(GpsSignature.FixedTimeEquals(signature, "invalid"));
    }
}
