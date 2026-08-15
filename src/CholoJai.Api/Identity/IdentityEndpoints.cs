using System.Security.Claims;
using CholoJai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace CholoJai.Api.Identity;

public static class IdentityEndpoints
{
    private const string LoginPurpose = "RegistrationOrLogin";

    public static IEndpointRouteBuilder MapIdentityEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1/auth");
        group.MapPost("/otp/challenges", RequestOtpAsync);
        group.MapPost("/otp/challenges/{challengeId:guid}/verify", VerifyOtpAsync);
        group.MapPost("/sessions/refresh", RefreshAsync);
        group.MapPost("/sessions/logout", LogoutAsync).RequireAuthorization();
        return endpoints;
    }

    private static async Task<IResult> RequestOtpAsync(
        RequestOtpRequest request,
        CholoJaiDbContext database,
        IOptions<IdentityOptions> options,
        IWebHostEnvironment environment,
        CancellationToken cancellationToken)
    {
        if (!PhoneNumber.TryNormalizeBangladesh(request.MobileNumber, out var mobile) || request.Purpose != LoginPurpose)
            return Validation("mobileNumber", "INVALID_AUTH_REQUEST");

        var now = DateTimeOffset.UtcNow;
        var recent = await database.OtpChallenges
            .Where(x => x.MobileE164 == mobile && x.Purpose == LoginPurpose && x.CreatedAtUtc >= now.AddHours(-1))
            .OrderByDescending(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);
        if (recent.Count >= 5 || recent.FirstOrDefault() is { } latest && latest.CreatedAtUtc > now.AddSeconds(-options.Value.OtpResendSeconds))
            return Results.Problem(statusCode: 429, title: "OTP_RATE_LIMITED", detail: "Please wait before requesting another code.");

        await database.OtpChallenges
            .Where(x => x.MobileE164 == mobile && x.Purpose == LoginPurpose && x.ConsumedAtUtc == null && x.InvalidatedAtUtc == null)
            .ExecuteUpdateAsync(update => update.SetProperty(x => x.InvalidatedAtUtc, now), cancellationToken);

        var otp = environment.IsDevelopment() && !string.IsNullOrWhiteSpace(options.Value.DevelopmentOtp)
            ? options.Value.DevelopmentOtp
            : IdentitySecurity.CreateOtp();
        var challenge = new OtpChallengeRecord
        {
            Id = Guid.NewGuid(), MobileE164 = mobile, Purpose = LoginPurpose,
            OtpHash = IdentitySecurity.Hash(options.Value.OtpHashKey, otp),
            CreatedAtUtc = now, ExpiresAtUtc = now.AddSeconds(options.Value.OtpLifetimeSeconds)
        };
        database.OtpChallenges.Add(challenge);
        await database.SaveChangesAsync(cancellationToken);

        return Results.Accepted(value: new
        {
            challengeId = challenge.Id,
            expiresAtUtc = challenge.ExpiresAtUtc,
            resendAfterSeconds = options.Value.OtpResendSeconds,
            developmentOtp = environment.IsDevelopment() ? otp : null
        });
    }

    private static async Task<IResult> VerifyOtpAsync(
        Guid challengeId,
        VerifyOtpRequest request,
        CholoJaiDbContext database,
        IOptions<IdentityOptions> options,
        TokenService tokens,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var challenge = await database.OtpChallenges.SingleOrDefaultAsync(x => x.Id == challengeId, cancellationToken);
        if (challenge is null || challenge.Purpose != LoginPurpose || challenge.ConsumedAtUtc is not null ||
            challenge.InvalidatedAtUtc is not null || challenge.ExpiresAtUtc <= now || challenge.AttemptCount >= options.Value.MaxOtpAttempts)
            return InvalidOtp();

        var suppliedHash = IdentitySecurity.Hash(options.Value.OtpHashKey, request.Otp ?? string.Empty);
        if (!IdentitySecurity.FixedTimeEquals(challenge.OtpHash, suppliedHash))
        {
            challenge.AttemptCount++;
            if (challenge.AttemptCount >= options.Value.MaxOtpAttempts) challenge.InvalidatedAtUtc = now;
            await database.SaveChangesAsync(cancellationToken);
            return InvalidOtp();
        }

        challenge.ConsumedAtUtc = now;
        var user = await database.Users.SingleOrDefaultAsync(x => x.MobileE164 == challenge.MobileE164, cancellationToken);
        if (user is null)
        {
            user = new UserRecord
            {
                Id = Guid.NewGuid(), MobileE164 = challenge.MobileE164, Role = "Passenger", Status = "Active",
                MobileVerifiedAtUtc = now, CreatedAtUtc = now, UpdatedAtUtc = now
            };
            database.Users.Add(user);
        }
        if (user.Status != "Active") return Results.Problem(statusCode: 403, title: "ACCOUNT_NOT_ACTIVE");
        user.MobileVerifiedAtUtc = now;
        user.UpdatedAtUtc = now;

        var refreshToken = IdentitySecurity.CreateRefreshToken();
        var session = new AuthSessionRecord
        {
            Id = Guid.NewGuid(), UserId = user.Id, TokenFamilyId = Guid.NewGuid(),
            RefreshTokenHash = IdentitySecurity.Hash(options.Value.OtpHashKey, refreshToken),
            IssuedAtUtc = now, ExpiresAtUtc = now.AddDays(options.Value.RefreshTokenDays)
        };
        database.AuthSessions.Add(session);
        await database.SaveChangesAsync(cancellationToken);
        return TokenResponse(tokens, user, session, refreshToken, now);
    }

    private static async Task<IResult> RefreshAsync(
        RefreshSessionRequest request,
        CholoJaiDbContext database,
        IOptions<IdentityOptions> options,
        TokenService tokens,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var hash = IdentitySecurity.Hash(options.Value.OtpHashKey, request.RefreshToken ?? string.Empty);
        var current = await database.AuthSessions.SingleOrDefaultAsync(x => x.RefreshTokenHash == hash, cancellationToken);
        if (current is null) return InvalidSession();
        if (current.RotatedAtUtc is not null || current.RevokedAtUtc is not null)
        {
            await database.AuthSessions.Where(x => x.TokenFamilyId == current.TokenFamilyId && x.RevokedAtUtc == null)
                .ExecuteUpdateAsync(update => update.SetProperty(x => x.RevokedAtUtc, now), cancellationToken);
            return InvalidSession();
        }
        if (current.ExpiresAtUtc <= now) return InvalidSession();

        var user = await database.Users.SingleAsync(x => x.Id == current.UserId, cancellationToken);
        if (user.Status != "Active") return InvalidSession();
        var nextToken = IdentitySecurity.CreateRefreshToken();
        var next = new AuthSessionRecord
        {
            Id = Guid.NewGuid(), UserId = user.Id, TokenFamilyId = current.TokenFamilyId,
            RefreshTokenHash = IdentitySecurity.Hash(options.Value.OtpHashKey, nextToken),
            IssuedAtUtc = now, ExpiresAtUtc = now.AddDays(options.Value.RefreshTokenDays)
        };
        current.RotatedAtUtc = now;
        current.ReplacedBySessionId = next.Id;
        database.AuthSessions.Add(next);
        await database.SaveChangesAsync(cancellationToken);
        return TokenResponse(tokens, user, next, nextToken, now);
    }

    private static async Task<IResult> LogoutAsync(
        ClaimsPrincipal principal,
        RefreshSessionRequest request,
        CholoJaiDbContext database,
        IOptions<IdentityOptions> options,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)) return InvalidSession();
        var hash = IdentitySecurity.Hash(options.Value.OtpHashKey, request.RefreshToken ?? string.Empty);
        var session = await database.AuthSessions.SingleOrDefaultAsync(x => x.UserId == userId && x.RefreshTokenHash == hash, cancellationToken);
        if (session is not null && session.RevokedAtUtc is null)
        {
            session.RevokedAtUtc = DateTimeOffset.UtcNow;
            await database.SaveChangesAsync(cancellationToken);
        }
        return Results.NoContent();
    }

    private static IResult TokenResponse(TokenService tokens, UserRecord user, AuthSessionRecord session, string refreshToken, DateTimeOffset now)
    {
        var access = tokens.CreateAccessToken(user.Id, session.Id, user.Role, now);
        return Results.Ok(new { accessToken = access.Token, accessTokenExpiresAtUtc = access.ExpiresAtUtc, refreshToken, refreshTokenExpiresAtUtc = session.ExpiresAtUtc, user = new { user.Id, user.Role, user.MobileE164 } });
    }

    private static IResult InvalidOtp() => Results.Problem(statusCode: 401, title: "OTP_INVALID_OR_EXPIRED", detail: "The code is invalid or expired.");
    private static IResult InvalidSession() => Results.Problem(statusCode: 401, title: "SESSION_INVALID", detail: "The session is invalid or expired.");
    private static IResult Validation(string field, string code) => Results.ValidationProblem(new Dictionary<string, string[]> { [field] = [code] });

    private sealed record RequestOtpRequest(string? MobileNumber, string? Purpose);
    private sealed record VerifyOtpRequest(string? Otp, string? DeviceName);
    private sealed record RefreshSessionRequest(string? RefreshToken);
}
