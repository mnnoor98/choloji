namespace CholoJai.Domain.Eligibility;

public enum EligibilityReason
{
    VehicleNotApproved,
    OwnerNotApproved,
    DriverNotAssigned,
    DriverNotApproved,
    CriticalDocumentMissing,
    CriticalDocumentExpired,
    VehicleNotAvailable,
    GpsLocationUnknown,
    GpsStale,
    GpsOffline,
    SubscriptionInactive,
    SubscriptionExpired,
    PublicVisibilitySuspended
}

