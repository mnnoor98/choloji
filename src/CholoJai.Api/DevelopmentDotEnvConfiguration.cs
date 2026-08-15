using Npgsql;

namespace CholoJai.Api;

internal static class DevelopmentDotEnvConfiguration
{
    public static IConfigurationBuilder AddDevelopmentDotEnv(
        this IConfigurationBuilder builder,
        IWebHostEnvironment environment,
        IConfiguration configuration)
    {
        if (!environment.IsDevelopment()) return builder;

        var path = FindDotEnv(environment.ContentRootPath);
        if (path is null) return builder;

        var values = Parse(path);
        var overrides = new Dictionary<string, string?>();

        if (string.IsNullOrWhiteSpace(configuration.GetConnectionString("CholoJai")) &&
            values.TryGetValue("POSTGRES_PASSWORD", out var password))
        {
            var connectionString = new NpgsqlConnectionStringBuilder
            {
                Host = values.GetValueOrDefault("POSTGRES_HOST", "localhost"),
                Port = int.TryParse(values.GetValueOrDefault("POSTGRES_PORT"), out var port) ? port : 5432,
                Database = values.GetValueOrDefault("POSTGRES_DB", "cholojai"),
                Username = values.GetValueOrDefault("POSTGRES_USER", "cholojai"),
                Password = password
            };
            overrides["ConnectionStrings:CholoJai"] = connectionString.ConnectionString;
        }

        if (values.TryGetValue("GPS_SIMULATOR_DEVICE_ID", out var deviceId) &&
            values.TryGetValue("GPS_SIMULATOR_SECRET", out var secret) &&
            string.IsNullOrWhiteSpace(configuration[$"GpsIngestion:DeviceSecrets:{deviceId}"]))
        {
            overrides[$"GpsIngestion:DeviceSecrets:{deviceId}"] = secret;
        }

        return builder.AddInMemoryCollection(overrides);
    }

    private static string? FindDotEnv(string contentRoot)
    {
        var directory = new DirectoryInfo(contentRoot);
        while (directory is not null)
        {
            var candidate = Path.Combine(directory.FullName, ".env");
            if (File.Exists(candidate)) return candidate;
            directory = directory.Parent;
        }

        return null;
    }

    private static Dictionary<string, string> Parse(string path)
    {
        var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var rawLine in File.ReadLines(path))
        {
            var line = rawLine.Trim();
            if (line.Length is 0 || line.StartsWith('#')) continue;
            var separator = line.IndexOf('=');
            if (separator <= 0) continue;

            var key = line[..separator].Trim();
            var value = line[(separator + 1)..].Trim();
            if (value.Length >= 2 && value[0] == value[^1] && value[0] is '\'' or '"')
                value = value[1..^1];
            values[key] = value;
        }

        return values;
    }
}
