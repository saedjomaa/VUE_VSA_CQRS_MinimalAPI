namespace DailyTaskManager.Web.Domain;

/// <summary>
/// A long-lived "session" key, given to the browser in an HttpOnly cookie at login. The browser can't read it
/// (JavaScript can't), it only sends it back to POST /api/auth/refresh to get a new short-lived access token.
///
/// We store only its SHA-256 hash, like a password: someone who reads the database can't use the tokens.
/// Every refresh REPLACES the token (rotation): the old one is revoked and points to the new one.
/// </summary>
public sealed class RefreshToken
{
    /// <summary>A SHA-256 hash written as hex: 64 characters.</summary>
    public const int TokenHashLength = 64;

    private RefreshToken() { }

    public Guid Id { get; private set; }

    /// <summary>Foreign key: the user this session belongs to (ApplicationUser 1 ── * RefreshToken).</summary>
    public Guid UserId { get; private set; }

    public string TokenHash { get; private set; } = null!;
    public DateTime CreatedAtUtc { get; private set; }
    public DateTime ExpiresAtUtc { get; private set; }

    /// <summary>Set when the token was used (rotated), logged out, or revoked because of a suspected theft.</summary>
    public DateTime? RevokedAtUtc { get; private set; }

    /// <summary>The token that replaced this one at a refresh (null if it was revoked for another reason).</summary>
    public Guid? ReplacedByTokenId { get; private set; }

    public static RefreshToken Create(Guid userId, string tokenHash, DateTime createdAtUtc, DateTime expiresAtUtc)
    {
        ArgumentOutOfRangeException.ThrowIfEqual(userId, Guid.Empty);
        ArgumentException.ThrowIfNullOrWhiteSpace(tokenHash);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(expiresAtUtc, createdAtUtc);

        return new RefreshToken
        {
            Id = Guid.CreateVersion7(),
            UserId = userId,
            TokenHash = tokenHash,
            CreatedAtUtc = createdAtUtc,
            ExpiresAtUtc = expiresAtUtc
        };
    }

    public bool IsRevoked => RevokedAtUtc is not null;

    public bool IsExpired(DateTime nowUtc) => ExpiresAtUtc <= nowUtc;

    /// <summary>Stops the token from working. replacedByTokenId = the new token, when this is a rotation.</summary>
    public void Revoke(DateTime nowUtc, Guid? replacedByTokenId = null)
    {
        if (IsRevoked)
        {
            return;
        }

        RevokedAtUtc = nowUtc;
        ReplacedByTokenId = replacedByTokenId;
    }
}
