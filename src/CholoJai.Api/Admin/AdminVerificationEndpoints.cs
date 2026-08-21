using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CholoJai.Api.Admin;

public static class AdminVerificationEndpoints
{
    private static readonly HashSet<string> Kinds = new(StringComparer.OrdinalIgnoreCase) { "owner", "driver", "vehicle" };
    private static readonly HashSet<string> Decisions = new(StringComparer.OrdinalIgnoreCase) { "Approved", "Rejected", "CorrectionRequired" };

    public static IEndpointRouteBuilder MapAdminVerificationEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1/admin/verification").WithTags("Admin Verification");
        group.MapGet("/applications", GetApplicationsAsync);
        group.MapGet("/applications/{id:guid}", GetApplicationAsync);
        group.MapPut("/applications/{id:guid}/decision", DecideAsync);
        return endpoints;
    }

    private static async Task<IResult> GetApplicationAsync(Guid id, CholoJaiDbContext database, CancellationToken cancellationToken)
    {
        var application = await database.OnboardingApplications.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (application is null) return Results.NotFound(new { code = "APPLICATION_NOT_FOUND" });
        var user = await database.Users.AsNoTracking().SingleOrDefaultAsync(x => x.Id == application.UserId, cancellationToken);
        var documents = await database.OnboardingDocuments.AsNoTracking().Where(x => x.ApplicationId == id).OrderBy(x => x.DocumentType).ToListAsync(cancellationToken);
        return Results.Ok(new { data = new
        {
            application.Id, application.FullName, mobile = user?.MobileE164, application.PresentAddress,
            application.PermanentAddress, application.EmergencyContact, application.LicenceCategory,
            application.LicenceExpiresOn, application.VehicleRegistration, application.VehicleType,
            application.Manufacturer, application.Model, application.Color, application.ManufacturingYear,
            status = ToDisplayStatus(application.Status), application.SubmittedAtUtc, application.DecisionReason,
            documents = documents.Select(x => new { type = x.DocumentType, expiry = x.ExpiryDate, x.Status })
        }});
    }

    private static async Task<IResult> GetApplicationsAsync(
        string kind,
        CholoJaiDbContext database,
        CancellationToken cancellationToken)
    {
        if (!Kinds.Contains(kind)) return Results.BadRequest(new { code = "VERIFICATION_KIND_INVALID" });

        var applications = await database.OnboardingApplications.AsNoTracking()
            .OrderByDescending(x => x.SubmittedAtUtc)
            .ToListAsync(cancellationToken);
        var userIds = applications.Select(x => x.UserId).Distinct().ToArray();
        var users = await database.Users.AsNoTracking().Where(x => userIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, cancellationToken);
        var applicationIds = applications.Select(x => x.Id).ToArray();
        var documents = await database.OnboardingDocuments.AsNoTracking().Where(x => applicationIds.Contains(x.ApplicationId)).ToListAsync(cancellationToken);

        var data = applications.Select(application => new
        {
            application.Id,
            kind = kind.ToLowerInvariant(),
            application.FullName,
            mobile = users.GetValueOrDefault(application.UserId)?.MobileE164,
            application.VehicleRegistration,
            application.VehicleType,
            status = ToDisplayStatus(application.Status),
            application.SubmittedAtUtc,
            application.DecisionReason,
            documentCount = documents.Count(x => x.ApplicationId == application.Id),
            documentExpirySoon = documents.Any(x => x.ApplicationId == application.Id && x.ExpiryDate <= DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)))
        });
        return Results.Ok(new { data });
    }

    private static async Task<IResult> DecideAsync(
        Guid id,
        VerificationDecisionRequest request,
        CholoJaiDbContext database,
        CancellationToken cancellationToken)
    {
        if (!Decisions.Contains(request.Decision)) return Results.BadRequest(new { code = "VERIFICATION_DECISION_INVALID" });
        if (!string.Equals(request.Decision, "Approved", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(request.Reason))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["reason"] = ["DECISION_REASON_REQUIRED"] });

        var application = await database.OnboardingApplications.SingleOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (application is null) return Results.NotFound(new { code = "APPLICATION_NOT_FOUND" });
        if (application.Status is "Approved" or "Rejected") return Results.Conflict(new { code = "APPLICATION_ALREADY_DECIDED" });

        application.Status = NormalizeDecision(request.Decision);
        application.DecisionReason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();
        await database.SaveChangesAsync(cancellationToken);
        return Results.Ok(new { data = new { application.Id, status = ToDisplayStatus(application.Status), application.DecisionReason } });
    }

    private static string NormalizeDecision(string decision) => decision.Equals("CorrectionRequired", StringComparison.OrdinalIgnoreCase) ? "CorrectionRequired" : char.ToUpperInvariant(decision[0]) + decision[1..].ToLowerInvariant();
    private static string ToDisplayStatus(string status) => status switch { "UnderReview" => "Under Review", "CorrectionRequired" => "Correction Required", _ => status };
    private sealed record VerificationDecisionRequest(string Decision, string? Reason);
}
