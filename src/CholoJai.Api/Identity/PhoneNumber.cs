using System.Text.RegularExpressions;

namespace CholoJai.Api.Identity;

public static partial class PhoneNumber
{
    public static bool TryNormalizeBangladesh(string? value, out string normalized)
    {
        var compact = NonPhoneCharacters().Replace(value ?? string.Empty, string.Empty);
        if (compact.StartsWith("01", StringComparison.Ordinal) && compact.Length == 11)
            compact = "+88" + compact;
        else if (compact.StartsWith("8801", StringComparison.Ordinal) && compact.Length == 13)
            compact = "+" + compact;

        normalized = compact;
        return BangladeshMobile().IsMatch(compact);
    }

    [GeneratedRegex("[\\s()-]")]
    private static partial Regex NonPhoneCharacters();

    [GeneratedRegex("^\\+8801[3-9]\\d{8}$")]
    private static partial Regex BangladeshMobile();
}
