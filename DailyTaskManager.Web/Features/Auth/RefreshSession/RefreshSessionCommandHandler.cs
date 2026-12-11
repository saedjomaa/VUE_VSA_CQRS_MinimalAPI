using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Domain;
using DailyTaskManager.Web.Features.Auth.Login;
using DailyTaskManager.Web.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DailyTaskManager.Web.Features.Auth.RefreshSession;

/// <summary>
/// Exchanges a valid refresh token for a NEW access token AND a NEW refresh token (rotation).
/// The old refresh token stops working at once, so each one can be used only one time.
/// </summary>
public sealed class RefreshSessionCommandHandler(
    AppDbContext db,
    UserManager<ApplicationUser> userManager,
    AuthSessionService sessionService,
    TimeProvider timeProvider,
    ILogger<RefreshSessionCommandHandler> logger)
    : ICommandHandler<RefreshSessionCommand, SignedInSession>
{
    /// <summary>
    /// Two requests of the SAME tab or two tabs can refresh at the same moment with the same cookie: the first
    /// rotates it, the second arrives with the now-revoked token. Within this short time that is normal, not theft.
    /// </summary>
    public static readonly TimeSpan ReuseGracePeriod = TimeSpan.FromSeconds(30);

    public async Task<Result<SignedInSession>> Handle(RefreshSessionCommand command, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(command.RefreshToken))
        {
            return AuthErrors.SessionExpired;
        }

        var now = timeProvider.GetUtcNow().UtcDateTime;
        var hash = AuthSessionService.Hash(command.RefreshToken);
        var token = await db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == hash, cancellationToken);

        if (token is null || token.IsExpired(now))
        {
            return AuthErrors.SessionExpired;
        }

        if (token.IsRevoked)
        {
            var isRecentRotation = token.ReplacedByTokenId is not null && now - token.RevokedAtUtc < ReuseGracePeriod;
            if (!isRecentRotation)
            {
                // A token that was already replaced is used AGAIN, long after: someone has a copy of it.
                // We can't know who is the real user, so we end ALL sessions of this user: the thief's too.
                logger.LogWarning("Refresh token reuse detected for user {UserId}: revoking all sessions", token.UserId);
                await db.RefreshTokens
                    .Where(t => t.UserId == token.UserId && t.RevokedAtUtc == null)
                    .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.RevokedAtUtc, now), cancellationToken);
            }

            return AuthErrors.SessionExpired;
        }

        var user = await userManager.FindByIdAsync(token.UserId.ToString());
        if (user is null)
        {
            return AuthErrors.SessionExpired;
        }

        // Rotation: new tokens, and the old refresh token is revoked and points to the new one. One SaveChanges
        // = one transaction: either both happen or neither does.
        var session = await sessionService.IssueAsync(user, cancellationToken);
        token.Revoke(now, replacedByTokenId: session.RefreshTokenId);
        await db.SaveChangesAsync(cancellationToken);

        return new SignedInSession(
            new LoginResponse(
                session.AccessToken.Token,
                session.AccessToken.ExpiresAtUtc,
                new LoginUserResponse(user.Id, user.FullName, user.Email!, session.Roles)),
            session.RefreshToken,
            session.RefreshTokenExpiresAtUtc);
    }
}
