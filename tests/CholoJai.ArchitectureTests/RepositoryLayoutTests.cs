namespace CholoJai.ArchitectureTests;

public sealed class RepositoryLayoutTests
{
    [Theory]
    [InlineData("src")]
    [InlineData("apps")]
    [InlineData("docs")]
    public void RequiredRepositoryDirectoryExists(string directory)
    {
        var root = FindRepositoryRoot();
        Assert.True(Directory.Exists(Path.Combine(root, directory)));
    }

    private static string FindRepositoryRoot()
    {
        var current = new DirectoryInfo(AppContext.BaseDirectory);
        while (current is not null && !File.Exists(Path.Combine(current.FullName, "global.json"))) current = current.Parent;
        return current?.FullName ?? throw new InvalidOperationException("Repository root was not found.");
    }
}
