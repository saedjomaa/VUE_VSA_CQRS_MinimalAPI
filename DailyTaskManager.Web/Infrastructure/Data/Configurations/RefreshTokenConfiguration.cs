using DailyTaskManager.Web.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DailyTaskManager.Web.Infrastructure.Data.Configurations;

internal sealed class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.ToTable("RefreshTokens");
        builder.HasKey(token => token.Id);

        builder.Property(token => token.TokenHash)
            .IsRequired()
            .HasMaxLength(RefreshToken.TokenHashLength)
            .IsFixedLength();

        // Every refresh looks a token up by its hash: unique, and fast thanks to the index.
        builder.HasIndex(token => token.TokenHash).IsUnique();

        // ApplicationUser 1 ── * RefreshToken. Cascade: deleting a user ends all their sessions.
        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(token => token.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // "All sessions of a user" (revoke all, clean up expired ones).
        builder.HasIndex(token => token.UserId);
    }
}
