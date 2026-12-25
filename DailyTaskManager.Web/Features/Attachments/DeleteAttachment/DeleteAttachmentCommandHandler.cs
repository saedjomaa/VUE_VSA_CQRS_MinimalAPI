using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Infrastructure.Data;
using DailyTaskManager.Web.Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;

namespace DailyTaskManager.Web.Features.Attachments.DeleteAttachment;

public sealed class DeleteAttachmentCommandHandler(
    AppDbContext db,
    IFileStorage fileStorage,
    ICurrentUser currentUser,
    ILogger<DeleteAttachmentCommandHandler> logger) : ICommandHandler<DeleteAttachmentCommand>
{
    public async Task<Result> Handle(DeleteAttachmentCommand command, CancellationToken cancellationToken)
    {
        // Three levels of ownership, like DownloadAttachment: attachment → task → project → owner.
        var attachment = await db.Attachments
            .FirstOrDefaultAsync(
                attachment => attachment.Id == command.AttachmentId &&
                              db.Tasks.Any(task =>
                                  task.Id == attachment.TaskItemId &&
                                  db.Projects.Any(project =>
                                      project.Id == task.ProjectId && project.OwnerId == currentUser.Id)),
                cancellationToken);

        if (attachment is null)
        {
            return Result.Failure(AttachmentErrors.NotFound);
        }

        // The row first, the file second: if the database fails, the file is still there and nothing is lost.
        db.Attachments.Remove(attachment);
        await db.SaveChangesAsync(cancellationToken);

        try
        {
            fileStorage.Delete(attachment.StoredFileName);
        }
        catch (IOException exception)
        {
            // For the user the attachment is gone. A file that is locked right now is only logged (see DeleteTask).
            logger.LogWarning(exception, "Could not delete attachment file {StoredFileName}", attachment.StoredFileName);
        }

        return Result.Success();
    }
}
