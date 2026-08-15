namespace CholoJai.Infrastructure.Persistence;

public sealed class ContactRevealAttemptRecord
{
    public Guid Id { get; set; }
    public Guid PassengerUserId { get; set; }
    public Guid VehicleId { get; set; }
    public Guid DriverId { get; set; }
    public DateOnly BusinessDate { get; set; }
    public required string IdempotencyKey { get; set; }
    public bool Allowed { get; set; }
    public required string ReasonCode { get; set; }
    public required string ConsentVersion { get; set; }
    public DateTimeOffset OccurredAtUtc { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
}
