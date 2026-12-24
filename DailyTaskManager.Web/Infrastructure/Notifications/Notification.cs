namespace DailyTaskManager.Web.Infrastructure.Notifications;

/// <summary>
/// One live message for a user: "something changed in your data". Sent as one Server-Sent Event:
/// the Type becomes the SSE "event:" line, the whole record the "data:" line (JSON).
/// It carries ids so the client knows WHAT to reload (this project's tasks, this task's comments).
/// </summary>
public sealed record Notification(
    string Type,
    Guid ProjectId,
    Guid TaskId,
    string TaskTitle,
    string Message,
    DateTime OccurredAtUtc);

/// <summary>The event names. The client listens for these strings, so they never change once used.</summary>
public static class NotificationTypes
{
    public const string TaskCreated = "task-created";
    public const string TaskStatusChanged = "task-status-changed";
    public const string CommentAdded = "comment-added";
}
