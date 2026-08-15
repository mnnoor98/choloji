using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace CholoJai.Api.Identity;

public static class IdentityDependencyInjection
{
    public static IServiceCollection AddCholoJaiIdentity(this IServiceCollection services, IConfiguration configuration, IWebHostEnvironment environment)
    {
        var section = configuration.GetSection(IdentityOptions.SectionName);
        var options = section.Get<IdentityOptions>() ?? new IdentityOptions();
        if (options.SigningKey.Length < 32 || options.OtpHashKey.Length < 32)
            throw new InvalidOperationException("Identity signing and OTP hash keys must each contain at least 32 characters.");
        if (!environment.IsDevelopment() && !string.IsNullOrWhiteSpace(options.DevelopmentOtp))
            throw new InvalidOperationException("A fixed development OTP cannot be enabled outside Development.");

        services.Configure<IdentityOptions>(section);
        services.AddSingleton<TokenService>();
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(jwt =>
            {
                jwt.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = options.Issuer,
                    ValidateAudience = true,
                    ValidAudience = options.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SigningKey)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30)
                };
            });
        services.AddAuthorization();
        return services;
    }
}
