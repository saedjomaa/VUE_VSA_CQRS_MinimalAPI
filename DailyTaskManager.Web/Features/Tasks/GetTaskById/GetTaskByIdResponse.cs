using DailyTaskManager.Web.Domain;

namespace DailyTaskManager.Web.Features.Tasks.GetTaskById;

/// <summary>One task for the task page: like a row of the list, plus the project it belongs to (for the link back).</summary>
public sealed record GetTaskByIdResponse(
    Guid Id,
    Guid ProjectId,
    string ProjectName,
    string Title,
    string? Description,
    TaskItemStatus Status,
    TaskPriority Priority,
    DateOnly? DueDate,
    bool IsOverdue,
    DateTime CreatedAtUtc,
    DateTime? CompletedAtUtc,
    IReadOnlyList<GetTaskByIdTagResponse> Tags,
    int CommentCount,
    int AttachmentCount);

/// <summary>A tag on the task.</summary>
public sealed record GetTaskByIdTagResponse(Guid Id, string Name, string Color);
