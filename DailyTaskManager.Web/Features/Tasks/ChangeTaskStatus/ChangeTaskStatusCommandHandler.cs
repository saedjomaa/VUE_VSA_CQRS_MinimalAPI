using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Infrastructure.Data;
using DailyTaskManager.Web.Infrastructure.Notifications;
using Microsoft.EntityFrameworkCore;

namespace DailyTaskManager.Web.Features.Tasks.ChangeTaskStatus;

/// <summary>
/// Changes only the status of a task. Its own slice (not part of UpdateTask) because it is the most
/// frequent change and it has its own rule: CompletedAtUtc follows the Done status.
/// </summary>
public sealed class ChangeTaskStatusCommandHandler(
    AppDbContext db,
    NotificationHub notifications,
    ICurrentUser currentUser,
    TimeProvider timeProvider) : ICommandHandler<ChangeTaskStatusCommand>
{
    public async Task<Result> Handle(ChangeTaskStatusCommand command, CancellationToken cancellationToken)
    {
        var task = await db.Tasks.FirstOrDefaultAsync(
            task => task.Id == command.TaskId &&
                    db.Projects.Any(project => project.Id == task.ProjectId && project.OwnerId == currentUser.Id),
            cancellationToken);

        if (task is null)
        {
            return Result.Failure(TaskErrors.NotFound);
        }

        var oldStatus = task.Status;
        var nowUtc = timeProvider.GetUtcNow().UtcDateTime;

        // The entity's rule: Done → CompletedAtUtc = now; leaving Done → null. Same status → nothing changes.
        task.ChangeStatus(command.Status!.Value, nowUtc);
        await db.SaveChangesAsync(cancellationToken);

        // Live notification, only AFTER the save succeeded and only if something really changed.
        if (task.Status != oldStatus)
        {
            notifications.Publish(currentUser.Id, new Notification(
                NotificationTypes.TaskStatusChanged,
                task.ProjectId,
                task.Id,
                task.Title,
                $"Moved from {oldStatus} to {task.Status}.",
                nowUtc));
        }

        return Result.Success();
    }
}
