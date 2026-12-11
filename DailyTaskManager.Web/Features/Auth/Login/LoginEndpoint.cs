using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.RateLimiting;
using DailyTaskManager.Web.Common.Results;

namespace DailyTaskManager.Web.Features.Auth.Login;

/// <summary>
/// Slice: POST /api/auth/login — checks email + password and starts a session:
///   - the body has a short-lived access token (JWT): the Vue app keeps it IN MEMORY and sends it as
///     "Authorization: Bearer {token}";
///   - the HttpOnly cookie "dtm_refresh" has the refresh token: JavaScript can't read it, the browser sends it
///     to /api/auth/refresh to get a new access token (after a page reload or when the old one expires).
/// </summary>
public sealed class LoginEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapPost("auth/login", HandleAsync)
            .WithName("Login")
            .AllowAnonymous()   // public: you can't be logged in before logging in
            .WithTags("Auth")
            .WithSummary("Log in")
            .WithDescription("Checks email and password, returns a JWT access token and sets the refresh-token " +
                             "cookie. Demo: demo@dailytasks.local / Demo123!")
            // At most a few attempts per minute from the same IP address (see AddAuthRateLimiting).
            .RequireRateLimiting(RateLimitingExtensions.AuthPolicy)
            .Produces<LoginResponse>(StatusCodes.Status200OK)
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

    private static async Task<IResult> HandleAsync(
        LoginCommand command,
        ICommandHandler<LoginCommand, SignedInSession> handler,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        var result = await handler.Handle(command, cancellationToken);
        return result.ToHttpResult(session =>
        {
            RefreshTokenCookie.Write(response, session.RefreshToken, session.RefreshTokenExpiresAtUtc);
            return TypedResults.Ok(session.Body);
        });
    }
}
