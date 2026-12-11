using DailyTaskManager.Web.Common.Cqrs;

namespace DailyTaskManager.Web.Features.Auth.Login;

/// <summary>The request of POST /api/auth/login.</summary>
public sealed record LoginCommand(string Email, string Password) : ICommand<SignedInSession>;
