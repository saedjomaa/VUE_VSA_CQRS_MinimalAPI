using DailyTaskManager.Web.Common.Cqrs;

namespace DailyTaskManager.Web.Features.Auth.Logout;

/// <summary>The request of POST /api/auth/logout: the refresh token from the cookie (null when there is none).</summary>
public sealed record LogoutCommand(string? RefreshToken) : ICommand;
