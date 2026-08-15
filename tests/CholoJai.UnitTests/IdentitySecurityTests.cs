using CholoJai.Api.Identity;

namespace CholoJai.UnitTests;

public sealed class IdentitySecurityTests
{
    [Theory]
    [InlineData("01700 000000", "+8801700000000")]
    [InlineData("+8801700000000", "+8801700000000")]
    [InlineData("8801700000000", "+8801700000000")]
    public void BangladeshMobileNumbersAreNormalized(string input, string expected)
    {
        Assert.True(PhoneNumber.TryNormalizeBangladesh(input, out var actual));
        Assert.Equal(expected, actual);
    }

    [Theory]
    [InlineData("12345")]
    [InlineData("+8801200000000")]
    [InlineData("+14155552671")]
    public void InvalidMobileNumbersAreRejected(string input)
    {
        Assert.False(PhoneNumber.TryNormalizeBangladesh(input, out _));
    }

    [Fact]
    public void SecretHashComparisonRejectsDifferentValues()
    {
        var first = IdentitySecurity.Hash("a-development-test-key-with-32-characters", "123456");
        var second = IdentitySecurity.Hash("a-development-test-key-with-32-characters", "654321");
        Assert.True(IdentitySecurity.FixedTimeEquals(first, first));
        Assert.False(IdentitySecurity.FixedTimeEquals(first, second));
    }
}
