using DailyTaskManager.Web.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DailyTaskManager.Web.Infrastructure.Data.Configurations;

internal sealed class TaskItemConfiguration : IEntityTypeConfiguration<TaskItem>
{
    public void Configure(EntityTypeBuilder<TaskItem> builder)
    {
        builder.ToTable("Tasks");
        builder.HasKey(task => task.Id);

        builder.Property(task => task.Title).IsRequired().HasMaxLength(TaskItem.MaximumTitleLength);
        builder.Property(task => task.Description).HasMaxLength(TaskItem.MaximumDescriptionLength);

        // Enums are stored as numbers (0, 1, 2), so "ORDER BY Priority" sorts Low < Medium < High.
        builder.Property(task => task.Status).IsRequired();
        builder.Property(task => task.Priority).IsRequired();

        // Loading the tasks of a project, also filtered by status, is common: this index makes that fast.
        builder.HasIndex(task => new { task.ProjectId, task.Status });

        // TaskItem * ── * Tag. A many-to-many needs a join table: "TaskItemTags" (TaskItemId, TagId).
        // We don't write a class for it; EF Core manages it. We only choose its table and column names
        // (otherwise EF would call the tag column "TagsId").
        // Tag has no "Tasks" navigation, so the relation is only navigable from the task.
        builder.HasMany(task => task.Tags)
            .WithMany()
            .UsingEntity(
                "TaskItemTags",
                tagSide => tagSide.HasOne(typeof(Tag)).WithMany().HasForeignKey("TagId"),
                taskSide => taskSide.HasOne(typeof(TaskItem)).WithMany().HasForeignKey("TaskItemId"),
                join => join.HasKey("TaskItemId", "TagId"));

        // TaskItem 1 ── * Comment and TaskItem 1 ── * Attachment. Deleting a task deletes them too.
        builder.HasMany(task => task.Comments)
            .WithOne()
            .HasForeignKey(comment => comment.TaskItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(task => task.Attachments)
            .WithOne()
            .HasForeignKey(attachment => attachment.TaskItemId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
