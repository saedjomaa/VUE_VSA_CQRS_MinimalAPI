using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Results;

namespace DailyTaskManager.Web.Features.Auth.Logout;

/// <summary>
/// Slice: POST /api/auth/logout — revokes the refresh token of this browser and deletes its cookie → 204.
/// The Vue app also forgets the access token it keeps in memory.
/// </summary>
public sealed class LogoutEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapPost("auth/logout", HandleAsync)
            .WithName("Logout")
            .AllowAnonymous()   // works even when the access token has already expired
            .WithTags("Auth")
            .WithSummary("Log out")
            .WithDescription("Ends this browser's session: the refresh-token cookie stops working and is deleted.")
            .Produces(StatusCodes.Status204NoContent);

    private static async Task<IResult> HandleAsync(
        HttpRequest request,
        HttpResponse response,
        ICommandHandler<LogoutCommand> handler,
        CancellationToken cancellationToken)
    {
        var result = await handler.Handle(new LogoutCommand(RefreshTokenCookie.Read(request)), cancellationToken);
        RefreshTokenCookie.Delete(response);
        return result.ToHttpResult();   // 204 No Content
    }
}
