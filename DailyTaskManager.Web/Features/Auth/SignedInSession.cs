using DailyTaskManager.Web.Features.Auth.Login;

namespace DailyTaskManager.Web.Features.Auth;

/// <summary>
/// The result of the Login and RefreshSession handlers: the JSON body for the Vue app (access token + user),
/// plus the refresh token, which the ENDPOINT puts into the HttpOnly cookie (cookies are HTTP, not handler, work).
/// Both slices answer with the same body (LoginResponse).
/// </summary>
public sealed record SignedInSession(LoginResponse Body, string RefreshToken, DateTimeOffset RefreshTokenExpiresAtUtc);
