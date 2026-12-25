using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Results;

namespace DailyTaskManager.Web.Features.Tasks.GetTaskById;

/// <summary>Slice: GET /api/tasks/{id} (one of the caller's tasks).</summary>
public sealed class GetTaskByIdEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapGet("tasks/{id:guid}", HandleAsync)
            .WithName("GetTaskById")
            .WithTags("Tasks")
            .WithSummary("Get one of my tasks")
            .WithDescription("Includes the project's id and name. Another user's task gives 404.")
            .Produces<GetTaskByIdResponse>(StatusCodes.Status200OK)
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

    private static async Task<IResult> HandleAsync(
        Guid id,
        IQueryHandler<GetTaskByIdQuery, GetTaskByIdResponse> handler,
        CancellationToken cancellationToken)
    {
        var result = await handler.Handle(new GetTaskByIdQuery(id), cancellationToken);
        return result.ToHttpResult();
    }
}
