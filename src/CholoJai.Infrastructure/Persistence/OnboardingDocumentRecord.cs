namespace CholoJai.Infrastructure.Persistence;

public sealed class OnboardingDocumentRecord
{
    public Guid Id { get; set; }
    public Guid ApplicationId { get; set; }
    public required string DocumentType { get; set; }
    public required string DocumentNumberCiphertext { get; set; }
    public DateOnly IssueDate { get; set; }
    public DateOnly ExpiryDate { get; set; }
    public required string Status { get; set; }
}
