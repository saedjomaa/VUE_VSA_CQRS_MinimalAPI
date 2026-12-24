using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Results;

namespace DailyTaskManager.Web.Features.Tasks.ChangeTaskStatus;

/// <summary>
/// Slice: PATCH /api/tasks/{id}/status — change the status of a task.
/// PATCH = change PART of a resource (only the status), unlike PUT which replaces all of it.
/// </summary>
public sealed class ChangeTaskStatusEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapPatch("tasks/{id:guid}/status", HandleAsync)
            .WithName("ChangeTaskStatus")
            .WithTags("Tasks")
            .WithSummary("Change the status of one of my tasks")
            .WithDescription("Body: { \"status\": \"Todo\" | \"InProgress\" | \"Done\" }. Done sets completedAtUtc; " +
                             "leaving Done clears it.")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

    private static async Task<IResult> HandleAsync(
        Guid id,
        ChangeTaskStatusRequest request,
        ICommandHandler<ChangeTaskStatusCommand> handler,
        CancellationToken cancellationToken)
    {
        var result = await handler.Handle(new ChangeTaskStatusCommand(id, request.Status), cancellationToken);
        return result.ToHttpResult();   // success → 204 No Content
    }
}
