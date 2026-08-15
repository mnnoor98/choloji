namespace CholoJai.BuildingBlocks.Clock;

public interface IClock
{
    DateTimeOffset UtcNow { get; }
}

