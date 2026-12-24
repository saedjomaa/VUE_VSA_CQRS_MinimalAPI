namespace DailyTaskManager.Web.Domain;

/// <summary>How far a task is: not started, being worked on, or finished.</summary>
public enum TaskItemStatus
{
    Todo = 0,
    InProgress = 1,
    Done = 2
}
