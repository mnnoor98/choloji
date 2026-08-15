using CholoJai.Domain.Vehicles;

namespace CholoJai.UnitTests;

public sealed class DriverAssignmentTests
{
    [Fact]
    public void EndClosesAnActiveAssignment()
    {
        var startedAt = new DateTimeOffset(2026, 8, 14, 8, 0, 0, TimeSpan.Zero);
        var assignment = new DriverAssignment(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), startedAt, null);
        var ended = assignment.End(startedAt.AddHours(1));
        Assert.False(ended.IsActive);
        Assert.Equal(startedAt.AddHours(1), ended.EffectiveTo);
    }
}
