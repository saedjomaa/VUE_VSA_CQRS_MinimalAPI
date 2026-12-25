using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Results;

namespace DailyTaskManager.Web.Features.Tasks.CreateTask;

/// <summary>
/// Slice: POST /api/projects/{projectId}/tasks — adds a task to one of the caller's projects.
/// The route says "a task OF this project": nested under the project because a task can't exist alone.
/// </summary>
public sealed class CreateTaskEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapPost("projects/{projectId:guid}/tasks", HandleAsync)
            .WithName("CreateTask")
            .WithTags("Tasks")
            .WithSummary("Create a task in one of my projects")
            .WithDescription("priority: Low, Medium (default), High. dueDate: \"2026-12-31\" (a day, no time). " +
                             "tagIds: ids of your own tags (optional, at most 10). A new task is always Todo.")
            .Produces<CreateTaskResponse>(StatusCodes.Status201Created)
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

    private static async Task<IResult> HandleAsync(
        Guid projectId,
        CreateTaskRequest request,
        ICommandHandler<CreateTaskCommand, CreateTaskResponse> handler,
        CancellationToken cancellationToken)
    {
        var command = new CreateTaskCommand(
            projectId, request.Title, request.Description, request.Priority, request.DueDate, request.TagIds);

        var result = await handler.Handle(command, cancellationToken);

        // 201 Created + Location header: where the new task can be read (GetTaskById).
        return result.ToHttpResult(task => TypedResults.Created($"/api/tasks/{task.Id}", task));
    }
}
