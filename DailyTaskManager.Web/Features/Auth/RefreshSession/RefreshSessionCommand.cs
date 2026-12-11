using DailyTaskManager.Web.Common.Cqrs;

namespace DailyTaskManager.Web.Features.Auth.RefreshSession;

/// <summary>
/// The request of POST /api/auth/refresh. It has no body: the refresh token comes from the HttpOnly cookie,
/// which the endpoint reads (null when the browser sent none).
/// </summary>
public sealed record RefreshSessionCommand(string? RefreshToken) : ICommand<SignedInSession>;
