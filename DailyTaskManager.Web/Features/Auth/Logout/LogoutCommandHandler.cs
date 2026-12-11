using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace DailyTaskManager.Web.Features.Auth.Logout;

/// <summary>
/// Ends THIS session: revokes its refresh token in the database, so the cookie can never be used again
/// (even if someone copied it). Other sessions of the user (other browsers) keep working.
/// Always succeeds: logging out twice, or without a cookie, is not an error.
/// </summary>
public sealed class LogoutCommandHandler(AppDbContext db, TimeProvider timeProvider)
    : ICommandHandler<LogoutCommand>
{
    public async Task<Result> Handle(LogoutCommand command, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(command.RefreshToken))
        {
            var hash = AuthSessionService.Hash(command.RefreshToken);
            var token = await db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == hash, cancellationToken);
            if (token is not null)
            {
                token.Revoke(timeProvider.GetUtcNow().UtcDateTime);
                await db.SaveChangesAsync(cancellationToken);
            }
        }

        return Result.Success();
    }
}
