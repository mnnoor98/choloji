namespace CholoJai.Api.Identity;

public sealed class IdentityOptions
{
    public const string SectionName = "Identity";
    public string Issuer { get; set; } = "cholojai-api";
    public string Audience { get; set; } = "cholojai-mobile";
    public string SigningKey { get; set; } = string.Empty;
    public string OtpHashKey { get; set; } = string.Empty;
    public string? DevelopmentOtp { get; set; }
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 30;
    public int OtpLifetimeSeconds { get; set; } = 120;
    public int OtpResendSeconds { get; set; } = 60;
    public int MaxOtpAttempts { get; set; } = 5;
}
