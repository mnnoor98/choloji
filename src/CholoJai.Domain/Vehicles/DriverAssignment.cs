namespace CholoJai.Domain.Vehicles;

public sealed record DriverAssignment(Guid Id, Guid VehicleId, Guid DriverProfileId, DateTimeOffset EffectiveFrom, DateTimeOffset? EffectiveTo)
{
    public bool IsActive => EffectiveTo is null;

    public bool IsEffectiveAt(DateTimeOffset timestamp) =>
        timestamp >= EffectiveFrom && (EffectiveTo is null || timestamp < EffectiveTo);

    public DriverAssignment End(DateTimeOffset endedAt)
    {
        if (!IsActive) throw new InvalidOperationException("The driver assignment has already ended.");
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(endedAt, EffectiveFrom);
        return this with { EffectiveTo = endedAt };
    }
}
