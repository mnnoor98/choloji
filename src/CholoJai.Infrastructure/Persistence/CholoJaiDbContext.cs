using Microsoft.EntityFrameworkCore;

namespace CholoJai.Infrastructure.Persistence;

public sealed class CholoJaiDbContext(DbContextOptions<CholoJaiDbContext> options) : DbContext(options)
{
    public DbSet<VehicleRecord> Vehicles => Set<VehicleRecord>();
    public DbSet<GpsDeviceRecord> GpsDevices => Set<GpsDeviceRecord>();
    public DbSet<GpsLocationRecord> GpsLocationHistory => Set<GpsLocationRecord>();
    public DbSet<VehicleLatestLocationRecord> VehicleLatestLocations => Set<VehicleLatestLocationRecord>();
    public DbSet<UserRecord> Users => Set<UserRecord>();
    public DbSet<OtpChallengeRecord> OtpChallenges => Set<OtpChallengeRecord>();
    public DbSet<AuthSessionRecord> AuthSessions => Set<AuthSessionRecord>();
    public DbSet<DriverProfileRecord> DriverProfiles => Set<DriverProfileRecord>();
    public DbSet<DriverAssignmentRecord> DriverAssignments => Set<DriverAssignmentRecord>();
    public DbSet<ContactRevealAttemptRecord> ContactRevealAttempts => Set<ContactRevealAttemptRecord>();
    public DbSet<OnboardingApplicationRecord> OnboardingApplications => Set<OnboardingApplicationRecord>();
    public DbSet<OnboardingDocumentRecord> OnboardingDocuments => Set<OnboardingDocumentRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresExtension("postgis");

        modelBuilder.Entity<UserRecord>(entity =>
        {
            entity.ToTable("users", "identity");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.MobileE164).HasMaxLength(20);
            entity.Property(x => x.Status).HasMaxLength(30);
            entity.Property(x => x.Role).HasMaxLength(30);
            entity.HasIndex(x => x.MobileE164).IsUnique();
        });

        modelBuilder.Entity<OtpChallengeRecord>(entity =>
        {
            entity.ToTable("otp_challenges", "identity");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.MobileE164).HasMaxLength(20);
            entity.Property(x => x.Purpose).HasMaxLength(40);
            entity.Property(x => x.OtpHash).HasMaxLength(128);
            entity.HasIndex(x => new { x.MobileE164, x.Purpose, x.CreatedAtUtc });
        });

        modelBuilder.Entity<AuthSessionRecord>(entity =>
        {
            entity.ToTable("auth_sessions", "identity");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.RefreshTokenHash).HasMaxLength(128);
            entity.HasIndex(x => x.RefreshTokenHash).IsUnique();
            entity.HasIndex(x => new { x.UserId, x.TokenFamilyId });
            entity.HasOne<UserRecord>().WithMany().HasForeignKey(x => x.UserId);
        });

        modelBuilder.Entity<DriverProfileRecord>(entity =>
        {
            entity.ToTable("driver_profiles", "identity");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.DisplayName).HasMaxLength(120);
            entity.Property(x => x.MobileE164).HasMaxLength(20);
        });

        modelBuilder.Entity<DriverAssignmentRecord>(entity =>
        {
            entity.ToTable("driver_assignments", "fleet");
            entity.HasKey(x => x.Id);
            entity.HasOne<VehicleRecord>().WithMany().HasForeignKey(x => x.VehicleId);
            entity.HasOne<DriverProfileRecord>().WithMany().HasForeignKey(x => x.DriverId);
        });

        modelBuilder.Entity<ContactRevealAttemptRecord>(entity =>
        {
            entity.ToTable("contact_reveal_attempts", "passenger");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.IdempotencyKey).HasMaxLength(100);
            entity.Property(x => x.ReasonCode).HasMaxLength(50);
            entity.Property(x => x.ConsentVersion).HasMaxLength(30);
            entity.Property(x => x.IpAddress).HasMaxLength(64);
            entity.Property(x => x.UserAgent).HasMaxLength(300);
            entity.HasIndex(x => new { x.PassengerUserId, x.IdempotencyKey }).IsUnique();
            entity.HasIndex(x => new { x.PassengerUserId, x.DriverId, x.BusinessDate });
        });

        modelBuilder.Entity<OnboardingApplicationRecord>(entity =>
        {
            entity.ToTable("applications", "onboarding");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.ApplicantType).HasMaxLength(30);
            entity.Property(x => x.Status).HasMaxLength(30);
            entity.Property(x => x.FullName).HasMaxLength(120);
            entity.Property(x => x.VehicleRegistration).HasMaxLength(80);
            entity.Property(x => x.VehicleType).HasMaxLength(50);
            entity.HasIndex(x => new { x.UserId, x.Status });
            entity.HasOne<UserRecord>().WithMany().HasForeignKey(x => x.UserId);
        });

        modelBuilder.Entity<OnboardingDocumentRecord>(entity =>
        {
            entity.ToTable("documents", "onboarding");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.DocumentType).HasMaxLength(50);
            entity.Property(x => x.Status).HasMaxLength(30);
            entity.HasIndex(x => new { x.ApplicationId, x.DocumentType }).IsUnique();
            entity.HasOne<OnboardingApplicationRecord>().WithMany().HasForeignKey(x => x.ApplicationId);
        });

        modelBuilder.Entity<VehicleRecord>(entity =>
        {
            entity.ToTable("vehicles", "fleet");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.RegistrationDisplay).HasMaxLength(80);
            entity.Property(x => x.VehicleType).HasMaxLength(50);
            entity.HasIndex(x => x.RegistrationDisplay).IsUnique();
        });

        modelBuilder.Entity<GpsDeviceRecord>(entity =>
        {
            entity.ToTable("gps_devices", "fleet");
            entity.HasKey(x => x.DeviceId);
            entity.Property(x => x.DeviceId).HasMaxLength(100);
            entity.HasIndex(x => x.VehicleId).IsUnique();
            entity.HasOne<VehicleRecord>().WithOne().HasForeignKey<GpsDeviceRecord>(x => x.VehicleId);
        });

        modelBuilder.Entity<GpsLocationRecord>(entity =>
        {
            entity.ToTable("gps_location_history", "fleet");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Position).HasColumnType("geography (point, 4326)");
            entity.HasIndex(x => x.MessageId).IsUnique();
            entity.HasIndex(x => new { x.VehicleId, x.ReceivedTimestampUtc });
            entity.HasIndex(x => x.Position).HasMethod("gist");
        });

        modelBuilder.Entity<VehicleLatestLocationRecord>(entity =>
        {
            entity.ToTable("vehicle_latest_locations", "fleet");
            entity.HasKey(x => x.VehicleId);
            entity.Property(x => x.Position).HasColumnType("geography (point, 4326)");
            entity.HasIndex(x => x.Position).HasMethod("gist");
            entity.HasIndex(x => x.ReceivedTimestampUtc);
            entity.HasOne<VehicleRecord>().WithOne().HasForeignKey<VehicleLatestLocationRecord>(x => x.VehicleId);
        });
    }
}
