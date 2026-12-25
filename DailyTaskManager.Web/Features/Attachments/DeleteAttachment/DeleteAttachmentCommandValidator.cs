using FluentValidation;

namespace DailyTaskManager.Web.Features.Attachments.DeleteAttachment;

public sealed class DeleteAttachmentCommandValidator : AbstractValidator<DeleteAttachmentCommand>
{
    public DeleteAttachmentCommandValidator()
    {
        RuleFor(command => command.AttachmentId).NotEmpty();
    }
}
