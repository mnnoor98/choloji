using System.Security.Claims;
using CholoJai.Api.Identity;
using CholoJai.Infrastructure.Persistence;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace CholoJai.Api.Onboarding;

public static class OnboardingEndpoints
{
    private static readonly string[] RequiredDocuments = ["RegistrationCertificate", "TaxToken", "FitnessCertificate"];

    public static IEndpointRouteBuilder MapOnboardingEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1/me/onboarding").RequireAuthorization();
        group.MapGet("/applications", GetApplicationsAsync);
        group.MapPost("/applications", SubmitApplicationAsync);
        return endpoints;
    }

    private static async Task<IResult> GetApplicationsAsync(ClaimsPrincipal principal, CholoJaiDbContext database, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(principal, out var userId)) return Results.Unauthorized();
        var applications = await database.OnboardingApplications.Where(x => x.UserId == userId)
            .OrderByDescending(x => x.SubmittedAtUtc).ToListAsync(cancellationToken);
        var ids = applications.Select(x => x.Id).ToArray();
        var documents = await database.OnboardingDocuments.Where(x => ids.Contains(x.ApplicationId)).ToListAsync(cancellationToken);
        return Results.Ok(new
        {
            data = applications.Select(application => new
            {
                application.Id, application.ApplicantType, application.Status, application.FullName,
                application.VehicleRegistration, application.VehicleType, application.RequestedSelfAsDriver,
                application.SubmittedAtUtc, application.DecisionReason,
                documents = documents.Where(x => x.ApplicationId == application.Id).Select(x => new { x.DocumentType, x.Status, x.ExpiryDate })
            })
        });
    }

    private static async Task<IResult> SubmitApplicationAsync(
        OnboardingRequest request,
        ClaimsPrincipal principal,
        CholoJaiDbContext database,
        IDataProtectionProvider protectionProvider,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(principal, out var userId)) return Results.Unauthorized();
        var errors = Validate(request);
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (await database.OnboardingApplications.AnyAsync(x => x.UserId == userId &&
            (x.Status == "Submitted" || x.Status == "UnderReview" || x.Status == "CorrectionRequired"), cancellationToken))
            return Results.Conflict(new { code = "ACTIVE_APPLICATION_EXISTS" });

        var now = DateTimeOffset.UtcNow;
        var protector = protectionProvider.CreateProtector("CholoJai.Onboarding.SensitiveValues.v1");
        var application = new OnboardingApplicationRecord
        {
            Id = Guid.NewGuid(), UserId = userId, ApplicantType = "OwnerDriver", Status = "Submitted",
            FullName = request.FullName.Trim(), NidCiphertext = protector.Protect(request.NidNumber.Trim()),
            PresentAddress = request.PresentAddress.Trim(), PermanentAddress = request.PermanentAddress.Trim(),
            DrivingLicenceCiphertext = protector.Protect(request.DrivingLicenceNumber.Trim()),
            LicenceCategory = request.LicenceCategory.Trim(), LicenceExpiresOn = request.LicenceExpiresOn,
            EmergencyContact = NormalizePhone(request.EmergencyContact), VehicleRegistration = request.VehicleRegistration.Trim().ToUpperInvariant(),
            VehicleType = request.VehicleType.Trim(), Manufacturer = request.Manufacturer.Trim(), Model = request.Model.Trim(), Color = request.Color.Trim(),
            ManufacturingYear = request.ManufacturingYear, EngineNumberCiphertext = protector.Protect(request.EngineNumber.Trim()),
            ChassisNumberCiphertext = protector.Protect(request.ChassisNumber.Trim()), RequestedSelfAsDriver = request.RequestedSelfAsDriver,
            CreatedAtUtc = now, SubmittedAtUtc = now
        };
        database.OnboardingApplications.Add(application);
        foreach (var document in request.Documents)
        {
            database.OnboardingDocuments.Add(new OnboardingDocumentRecord
            {
                Id = Guid.NewGuid(), ApplicationId = application.Id, DocumentType = document.DocumentType,
                DocumentNumberCiphertext = protector.Protect(document.DocumentNumber.Trim()),
                IssueDate = document.IssueDate, ExpiryDate = document.ExpiryDate, Status = "Submitted"
            });
        }

        try { await database.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException) { return Results.Conflict(new { code = "APPLICATION_CONFLICT" }); }
        return Results.Created($"/api/v1/me/onboarding/applications/{application.Id}", new { data = new { application.Id, application.Status, application.SubmittedAtUtc } });
    }

    private static Dictionary<string, string[]> Validate(OnboardingRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        static bool Missing(string? value) => string.IsNullOrWhiteSpace(value);
        if (Missing(request.FullName) || request.FullName.Trim().Length < 3) errors["fullName"] = ["FULL_NAME_REQUIRED"];
        if (Missing(request.NidNumber) || request.NidNumber.Trim().Length is < 10 or > 17 || !request.NidNumber.Trim().All(char.IsAsciiDigit)) errors["nidNumber"] = ["NID_INVALID"];
        if (Missing(request.PresentAddress)) errors["presentAddress"] = ["PRESENT_ADDRESS_REQUIRED"];
        if (Missing(request.PermanentAddress)) errors["permanentAddress"] = ["PERMANENT_ADDRESS_REQUIRED"];
        if (Missing(request.DrivingLicenceNumber)) errors["drivingLicenceNumber"] = ["DRIVING_LICENCE_REQUIRED"];
        if (Missing(request.LicenceCategory)) errors["licenceCategory"] = ["LICENCE_CATEGORY_REQUIRED"];
        if (request.LicenceExpiresOn <= DateOnly.FromDateTime(DateTime.UtcNow)) errors["licenceExpiresOn"] = ["LICENCE_EXPIRED"];
        if (!PhoneNumber.TryNormalizeBangladesh(request.EmergencyContact, out _)) errors["emergencyContact"] = ["EMERGENCY_CONTACT_INVALID"];
        if (Missing(request.VehicleRegistration)) errors["vehicleRegistration"] = ["REGISTRATION_REQUIRED"];
        if (Missing(request.VehicleType) || !new[] { "car", "microbus", "pickup" }.Contains(request.VehicleType, StringComparer.OrdinalIgnoreCase)) errors["vehicleType"] = ["VEHICLE_TYPE_INVALID"];
        if (Missing(request.Manufacturer) || Missing(request.Model) || Missing(request.Color)) errors["vehicle"] = ["VEHICLE_DETAILS_REQUIRED"];
        if (request.ManufacturingYear is < 1980 || request.ManufacturingYear > 2027) errors["manufacturingYear"] = ["MANUFACTURING_YEAR_INVALID"];
        if (Missing(request.EngineNumber) || Missing(request.ChassisNumber)) errors["vehicleIdentifiers"] = ["ENGINE_AND_CHASSIS_REQUIRED"];
        if (!request.TermsAccepted) errors["termsAccepted"] = ["TERMS_ACCEPTANCE_REQUIRED"];
        var types = request.Documents.Select(x => x.DocumentType).ToHashSet(StringComparer.Ordinal);
        if (RequiredDocuments.Any(required => !types.Contains(required))) errors["documents"] = ["REQUIRED_DOCUMENTS_MISSING"];
        if (request.Documents.Any(x => Missing(x.DocumentNumber) || x.IssueDate >= x.ExpiryDate || x.ExpiryDate <= DateOnly.FromDateTime(DateTime.UtcNow))) errors["documentDates"] = ["DOCUMENT_INVALID_OR_EXPIRED"];
        if (request.Documents.GroupBy(x => x.DocumentType).Any(x => x.Count() > 1)) errors["documentTypes"] = ["DUPLICATE_DOCUMENT_TYPE"];
        return errors;
    }

    private static string NormalizePhone(string value) { PhoneNumber.TryNormalizeBangladesh(value, out var normalized); return normalized; }
    private static bool TryGetUserId(ClaimsPrincipal principal, out Guid userId) => Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out userId);

    private sealed record OnboardingRequest(string FullName, string NidNumber, string PresentAddress, string PermanentAddress,
        string DrivingLicenceNumber, string LicenceCategory, DateOnly LicenceExpiresOn, string EmergencyContact,
        string VehicleRegistration, string VehicleType, string Manufacturer, string Model, string Color, int ManufacturingYear,
        string EngineNumber, string ChassisNumber, bool RequestedSelfAsDriver, bool TermsAccepted, OnboardingDocumentRequest[] Documents);
    private sealed record OnboardingDocumentRequest(string DocumentType, string DocumentNumber, DateOnly IssueDate, DateOnly ExpiryDate);
}
