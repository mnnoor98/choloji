namespace CholoJai.Api.PassengerDirectory;

public sealed class ContactRevealOptions
{
    public const string SectionName = "ContactReveal";
    public int DailyUniqueDriverLimit { get; set; } = 10;
    public string ConsentVersion { get; set; } = "contact-access-v1";
}
