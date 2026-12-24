namespace DailyTaskManager.Web.Domain;

/// <summary>
/// A task inside a project.
/// Named TaskItem, not Task, so it never clashes with System.Threading.Tasks.Task used by async code.
/// </summary>
public sealed class TaskItem
{
    public const int MaximumTitleLength = 200;
    public const int MaximumDescriptionLength = 4000;

    private readonly List<Tag> _tags = [];
    private readonly List<Comment> _comments = [];
    private readonly List<Attachment> _attachments = [];

    private TaskItem() { }

    public Guid Id { get; private set; }

    /// <summary>Foreign key: the project the task belongs to (Project 1 ── * TaskItem).</summary>
    public Guid ProjectId { get; private set; }

    public string Title { get; private set; } = null!;
    public string? Description { get; private set; }
    public TaskItemStatus Status { get; private set; } = TaskItemStatus.Todo;
    public TaskPriority Priority { get; private set; } = TaskPriority.Medium;

    /// <summary>A calendar day, without a time: "due on 2026-12-10".</summary>
    public DateOnly? DueDate { get; private set; }

    public DateTime CreatedAtUtc { get; private set; }

    /// <summary>Set when the task moves to Done, cleared when it leaves Done.</summary>
    public DateTime? CompletedAtUtc { get; private set; }

    /// <summary>Many-to-many: a task has many tags, a tag is on many tasks (TaskItem * ── * Tag).</summary>
    public IReadOnlyCollection<Tag> Tags => _tags;

    public IReadOnlyCollection<Comment> Comments => _comments;           // TaskItem 1 ── * Comment
    public IReadOnlyCollection<Attachment> Attachments => _attachments;  // TaskItem 1 ── * Attachment

    public static TaskItem Create(
        Guid projectId, string title, string? description, TaskPriority priority, DateOnly? dueDate, DateTime createdAtUtc)
    {
        ArgumentOutOfRangeException.ThrowIfEqual(projectId, Guid.Empty);

        var task = new TaskItem
        {
            Id = Guid.CreateVersion7(),
            ProjectId = projectId,
            CreatedAtUtc = createdAtUtc
        };

        // Validation happens here: Update() checks and sets title, description, priority and due date,
        // so Create() and Update() always apply exactly the same rules.
        task.Update(title, description, priority, dueDate);
        return task;
    }

    public void Update(string title, string? description, TaskPriority priority, DateOnly? dueDate)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(title.Trim().Length, MaximumTitleLength);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(description?.Trim().Length ?? 0, MaximumDescriptionLength);

        Title = title.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Priority = priority;
        DueDate = dueDate;
    }

    /// <summary>Changes the status. Keeps CompletedAtUtc in step with the status.</summary>
    public void ChangeStatus(TaskItemStatus status, DateTime nowUtc)
    {
        if (status == Status)
        {
            return;
        }

        Status = status;
        CompletedAtUtc = status == TaskItemStatus.Done ? nowUtc : null;
    }

    /// <summary>Replaces the task's tags with the given ones.</summary>
    public void SetTags(IEnumerable<Tag> tags)
    {
        _tags.Clear();
        _tags.AddRange(tags.DistinctBy(tag => tag.Id));
    }

    /// <summary>Overdue = has a due date in the past and is not done yet.</summary>
    public bool IsOverdue(DateOnly today) => DueDate < today && Status != TaskItemStatus.Done;
}
