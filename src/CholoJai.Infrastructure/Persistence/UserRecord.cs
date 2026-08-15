namespace CholoJai.Infrastructure.Persistence;

public sealed class UserRecord
{
    public Guid Id { get; set; }
    public required string MobileE164 { get; set; }
    public string Status { get; set; } = "Active";
    public string Role { get; set; } = "Passenger";
    public DateTimeOffset MobileVerifiedAtUtc { get; set; }
    public DateTimeOffset CreatedAtUtc { get; set; }
    public DateTimeOffset UpdatedAtUtc { get; set; }
}
