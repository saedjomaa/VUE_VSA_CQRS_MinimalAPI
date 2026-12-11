using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Domain;
using DailyTaskManager.Web.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;

namespace DailyTaskManager.Web.Features.Auth.Login;

public sealed class LoginCommandHandler(
    UserManager<ApplicationUser> userManager,
    AuthSessionService sessionService,
    AppDbContext db)
    : ICommandHandler<LoginCommand, SignedInSession>
{
    public async Task<Result<SignedInSession>> Handle(LoginCommand command, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(command.Email.Trim());
        if (user is null)
        {
            return AuthErrors.InvalidCredentials;
        }

        // Identity's lockout: after MaxFailedAccessAttempts (5) wrong passwords the account is locked
        // for DefaultLockoutTimeSpan (5 minutes). While locked, even the right password is refused.
        if (await userManager.IsLockedOutAsync(user))
        {
            return AuthErrors.LockedOut;
        }

        if (!await userManager.CheckPasswordAsync(user, command.Password))
        {
            // Counts the failure; on the 5th one Identity sets LockoutEnd = now + 5 minutes.
            await userManager.AccessFailedAsync(user);
            return await userManager.IsLockedOutAsync(user) ? AuthErrors.LockedOut : AuthErrors.InvalidCredentials;
        }

        // Right password: start counting failures from zero again.
        await userManager.ResetAccessFailedCountAsync(user);

        // A new session: a short access token (with the user's roles inside) + a refresh token (saved as a hash).
        var session = await sessionService.IssueAsync(user, cancellationToken);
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
