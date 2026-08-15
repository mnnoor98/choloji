using System.Security.Cryptography;
using System.Text;

namespace CholoJai.Api.FleetGps;

public static class GpsSignature
{
    public static string Create(string secret, string method, string path, string timestamp, string nonce, ReadOnlySpan<byte> body, string deviceId)
    {
        var bodyHash = Convert.ToHexStringLower(SHA256.HashData(body));
        var canonical = string.Join('\n', method.ToUpperInvariant(), path, timestamp, nonce, bodyHash, deviceId);
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        return Convert.ToBase64String(hmac.ComputeHash(Encoding.UTF8.GetBytes(canonical)));
    }

    public static bool FixedTimeEquals(string expected, string supplied)
    {
        try
        {
            return CryptographicOperations.FixedTimeEquals(Convert.FromBase64String(expected), Convert.FromBase64String(supplied));
        }
        catch (FormatException)
        {
            return false;
        }
    }
}

