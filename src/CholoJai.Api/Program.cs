using CholoJai.Api;
using CholoJai.Api.FleetGps;
using CholoJai.Api.Identity;
using CholoJai.Api.PassengerDirectory;
using CholoJai.Api.Onboarding;
using CholoJai.Api.Admin;
using CholoJai.Infrastructure;
using Microsoft.AspNetCore.DataProtection;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddDevelopmentDotEnv(builder.Environment, builder.Configuration);
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddHealthChecks();
builder.Services.AddMemoryCache();
builder.Services.AddDataProtection()
    .SetApplicationName("CholoJai")
    .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(builder.Environment.ContentRootPath, "..", "..", "tmp", "data-protection")));
builder.Services.AddCholoJaiIdentity(builder.Configuration, builder.Environment);
builder.Services.Configure<GpsIngestionOptions>(builder.Configuration.GetSection(GpsIngestionOptions.SectionName));
builder.Services.Configure<ContactRevealOptions>(builder.Configuration.GetSection(ContactRevealOptions.SectionName));
builder.Services.AddCholoJaiInfrastructure(builder.Configuration);
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddHostedService<DevelopmentDemoFleetService>();
}

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapHealthChecks("/health/live");
app.MapHealthChecks("/health/ready");
app.MapGpsEndpoints();
app.MapIdentityEndpoints();
app.MapOnboardingEndpoints();
app.MapPassengerDirectoryEndpoints();
app.MapAdminFleetEndpoints();
app.MapAdminVerificationEndpoints();

app.MapGet("/api/v1/system/info", () => Results.Ok(new
{
    service = "cholojai-api",
    apiVersion = "v1",
    utcNow = DateTimeOffset.UtcNow
}))
.WithName("GetSystemInfo");

app.Run();

public partial class Program;
