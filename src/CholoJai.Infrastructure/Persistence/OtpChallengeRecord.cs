namespace CholoJai.Infrastructure.Persistence;

public sealed class OtpChallengeRecord
{
    public Guid Id { get; set; }
    public required string MobileE164 { get; set; }
    public required string Purpose { get; set; }
    public required string OtpHash { get; set; }
    public int AttemptCount { get; set; }
    public DateTimeOffset CreatedAtUtc { get; set; }
    public DateTimeOffset ExpiresAtUtc { get; set; }
    public DateTimeOffset? ConsumedAtUtc { get; set; }
    public DateTimeOffset? InvalidatedAtUtc { get; set; }
}
