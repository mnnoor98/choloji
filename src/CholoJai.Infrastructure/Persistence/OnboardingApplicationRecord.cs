namespace CholoJai.Infrastructure.Persistence;

public sealed class OnboardingApplicationRecord
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public required string ApplicantType { get; set; }
    public required string Status { get; set; }
    public required string FullName { get; set; }
    public required string NidCiphertext { get; set; }
    public required string PresentAddress { get; set; }
    public required string PermanentAddress { get; set; }
    public required string DrivingLicenceCiphertext { get; set; }
    public required string LicenceCategory { get; set; }
    public DateOnly LicenceExpiresOn { get; set; }
    public required string EmergencyContact { get; set; }
    public required string VehicleRegistration { get; set; }
    public required string VehicleType { get; set; }
    public required string Manufacturer { get; set; }
    public required string Model { get; set; }
    public required string Color { get; set; }
    public int ManufacturingYear { get; set; }
    public required string EngineNumberCiphertext { get; set; }
    public required string ChassisNumberCiphertext { get; set; }
    public bool RequestedSelfAsDriver { get; set; }
    public DateTimeOffset CreatedAtUtc { get; set; }
    public DateTimeOffset SubmittedAtUtc { get; set; }
    public string? DecisionReason { get; set; }
}
