using System.Security.Cryptography;
using System.Text;
using DailyTaskManager.Web.Domain;
using DailyTaskManager.Web.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DailyTaskManager.Web.Common.Auth;

/// <summary>What a login or a refresh gives the user: a short access token (JSON body) and a refresh token (cookie).</summary>
public sealed record IssuedSession(
    AccessToken AccessToken,
    IReadOnlyList<string> Roles,
    Guid RefreshTokenId,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAtUtc);

/// <summary>
/// Starts a session for a user: creates the access token (JWT) and a new refresh token. Used by the Login and
/// RefreshSession slices, so both create sessions the same way. It ADDS the refresh token to the DbContext but
/// does not save: the handler saves once, together with its own changes (e.g. revoking the old token).
/// </summary>
public sealed class AuthSessionService(
    AppDbContext db,
    UserManager<ApplicationUser> userManager,
    TokenService tokenService,
    IOptions<JwtOptions> options,
    TimeProvider timeProvider)
{
    public async Task<IssuedSession> IssueAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();

        // Roles are read here, so a role change takes effect at the next refresh (at most 15 minutes).
        var roles = (await userManager.GetRolesAsync(user)).ToList();
        var accessToken = tokenService.CreateToken(user, roles);

        // 32 random bytes from a cryptographic generator: impossible to guess. The browser gets this value;
        // the database only gets its hash.
        var refreshToken = Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var expiresAt = now.AddDays(options.Value.RefreshTokenDays);

        var entity = Domain.RefreshToken.Create(user.Id, Hash(refreshToken), now.UtcDateTime, expiresAt.UtcDateTime);
        db.RefreshTokens.Add(entity);

        // Housekeeping: this user's expired tokens are useless, delete them (revoked but not yet expired ones stay,
        // they are needed to recognise a stolen token that is used again).
        await db.RefreshTokens
            .Where(token => token.UserId == user.Id && token.ExpiresAtUtc <= now.UtcDateTime)
            .ExecuteDeleteAsync(cancellationToken);

        return new IssuedSession(accessToken, roles, entity.Id, refreshToken, expiresAt);
    }

    /// <summary>SHA-256 of the token, as 64 hex characters. Same input → same hash, so we can look it up.</summary>
    public static string Hash(string refreshToken) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken)));

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
