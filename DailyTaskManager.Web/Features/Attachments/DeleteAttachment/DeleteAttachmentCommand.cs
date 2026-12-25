using DailyTaskManager.Web.Common.Cqrs;

namespace DailyTaskManager.Web.Features.Attachments.DeleteAttachment;

/// <summary>The attachment id from the route. Returns no value (→ 204).</summary>
public sealed record DeleteAttachmentCommand(Guid AttachmentId) : ICommand;
