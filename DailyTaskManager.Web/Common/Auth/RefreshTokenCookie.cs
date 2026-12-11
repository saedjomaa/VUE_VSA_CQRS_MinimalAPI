namespace DailyTaskManager.Web.Common.Auth;

/// <summary>
/// The cookie that carries the refresh token. Its settings ARE the security of this design:
///   - HttpOnly: JavaScript can't read it, so an XSS script can't steal it.
///   - Secure: sent over HTTPS only (browsers also allow http://localhost, for development).
///   - SameSite=Strict: the browser never sends it with a request started by another site (blocks CSRF).
///   - Path=/api/auth: sent ONLY to the auth endpoints, not with every API request.
/// </summary>
public static class RefreshTokenCookie
{
    public const string Name = "dtm_refresh";
    private const string Path = "/api/auth";

    public static string? Read(HttpRequest request) => request.Cookies[Name];

    public static void Write(HttpResponse response, string refreshToken, DateTimeOffset expiresAtUtc) =>
        response.Cookies.Append(Name, refreshToken, CreateOptions(expiresAtUtc));

    public static void Delete(HttpResponse response) =>
        response.Cookies.Delete(Name, CreateOptions(expiresAtUtc: null));

    private static CookieOptions CreateOptions(DateTimeOffset? expiresAtUtc) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = Path,
        Expires = expiresAtUtc,
        IsEssential = true   // needed for the app to work; not a tracking cookie
    };
}
