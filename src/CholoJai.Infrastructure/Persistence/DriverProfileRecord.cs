namespace CholoJai.Infrastructure.Persistence;

public sealed class DriverProfileRecord
{
    public Guid Id { get; set; }
    public required string DisplayName { get; set; }
    public required string MobileE164 { get; set; }
    public bool Verified { get; set; }
}
