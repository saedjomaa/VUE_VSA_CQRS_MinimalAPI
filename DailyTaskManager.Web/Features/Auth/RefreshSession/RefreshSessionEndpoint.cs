using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Features.Auth.Login;

namespace DailyTaskManager.Web.Features.Auth.RefreshSession;

/// <summary>
/// Slice: POST /api/auth/refresh — reads the refresh-token cookie and returns a new access token (same body as
/// login) with a new cookie. The Vue app calls it when the page loads (to stay logged in after a reload) and
/// when an API call answers 401 because the access token expired.
/// </summary>
public sealed class RefreshSessionEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapPost("auth/refresh", HandleAsync)
            .WithName("RefreshSession")
            .AllowAnonymous()   // the access token may already be expired: the cookie is the proof
            .WithTags("Auth")
            .WithSummary("Get a new access token")
            .WithDescription("Uses the HttpOnly refresh-token cookie set by login. Each refresh token works once: " +
                             "the answer sets a new one.")
            .Produces<LoginResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);

    private static async Task<IResult> HandleAsync(
        HttpRequest request,
        HttpResponse response,
        ICommandHandler<RefreshSessionCommand, SignedInSession> handler,
        CancellationToken cancellationToken)
    {
        var result = await handler.Handle(new RefreshSessionCommand(RefreshTokenCookie.Read(request)), cancellationToken);

        if (result.IsFailure)
        {
            // The cookie is useless now: remove it from the browser.
            RefreshTokenCookie.Delete(response);
        }

        return result.ToHttpResult(session =>
        {
            RefreshTokenCookie.Write(response, session.RefreshToken, session.RefreshTokenExpiresAtUtc);
            return TypedResults.Ok(session.Body);
        });
    }
}
