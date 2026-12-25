using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Results;

namespace DailyTaskManager.Web.Features.Attachments.DeleteAttachment;

/// <summary>Slice: DELETE /api/attachments/{id} — deletes a file of one of the caller's tasks.</summary>
public sealed class DeleteAttachmentEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app) =>
        app.MapDelete("attachments/{id:guid}", HandleAsync)
            .WithName("DeleteAttachment")
            .WithTags("Attachments")
            .WithSummary("Delete a file of one of my tasks")
            .WithDescription("Deletes the database row and the file on the disk. Cannot be undone.")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesValidationProblem()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

    private static async Task<IResult> HandleAsync(
        Guid id,
        ICommandHandler<DeleteAttachmentCommand> handler,
        CancellationToken cancellationToken)
    {
        var result = await handler.Handle(new DeleteAttachmentCommand(id), cancellationToken);
        return result.ToHttpResult();   // success → 204 No Content
    }
}
