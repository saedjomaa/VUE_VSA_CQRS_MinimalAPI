using DailyTaskManager.Web.Domain;

namespace DailyTaskManager.Web.Features.Tasks.GetTasksByProject;

/// <summary>One task in the list: everything a table row needs, counts instead of the full lists.</summary>
public sealed record GetTasksByProjectResponse(
    Guid Id,
    string Title,
    string? Description,
    TaskItemStatus Status,
    TaskPriority Priority,
    DateOnly? DueDate,
    bool IsOverdue,
    DateTime CreatedAtUtc,
    DateTime? CompletedAtUtc,
    IReadOnlyList<GetTasksByProjectTagResponse> Tags,
    int CommentCount,
    int AttachmentCount);

/// <summary>A tag on a task in the list.</summary>
public sealed record GetTasksByProjectTagResponse(Guid Id, string Name, string Color);
