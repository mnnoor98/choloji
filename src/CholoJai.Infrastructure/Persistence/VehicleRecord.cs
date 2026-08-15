namespace CholoJai.Infrastructure.Persistence;

public sealed class VehicleRecord
{
    public Guid Id { get; set; }
    public required string RegistrationDisplay { get; set; }
    public required string VehicleType { get; set; }
    public bool VehicleApproved { get; set; }
    public bool OwnerApproved { get; set; }
    public bool DriverApproved { get; set; }
    public bool CriticalDocumentsValid { get; set; }
    public bool Available { get; set; }
    public bool SubscriptionEligible { get; set; }
    public bool PublicVisibilitySuspended { get; set; }
}

