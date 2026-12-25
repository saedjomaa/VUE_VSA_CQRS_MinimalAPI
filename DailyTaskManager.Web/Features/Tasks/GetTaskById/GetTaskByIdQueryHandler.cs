using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Domain;
using DailyTaskManager.Web.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace DailyTaskManager.Web.Features.Tasks.GetTaskById;

public sealed class GetTaskByIdQueryHandler(AppDbContext db, ICurrentUser currentUser, TimeProvider timeProvider)
    : IQueryHandler<GetTaskByIdQuery, GetTaskByIdResponse>
{
    public async Task<Result<GetTaskByIdResponse>> Handle(GetTaskByIdQuery query, CancellationToken cancellationToken)
    {
        // "Today" for the user = the local calendar day, the same as in GetTasksByProject.
        var today = DateOnly.FromDateTime(timeProvider.GetLocalNow().DateTime);

        // A task has no owner of its own: it is mine if its PROJECT is mine. We need the project's name anyway,
        // so a JOIN brings both. Someone else's task gives no row, so it is "not found".
        var task = await db.Tasks
            .AsNoTracking()
            .Where(task => task.Id == query.TaskId)
            .Join(
                db.Projects.Where(project => project.OwnerId == currentUser.Id),
                task => task.ProjectId,
                project => project.Id,
                (task, project) => new GetTaskByIdResponse(
                    task.Id,
                    project.Id,
                    project.Name,
                    task.Title,
                    task.Description,
                    task.Status,
                    task.Priority,
                    task.DueDate,
                    task.DueDate < today && task.Status != TaskItemStatus.Done,
                    task.CreatedAtUtc,
                    task.CompletedAtUtc,
                    task.Tags
                        .OrderBy(tag => tag.Name)
                        .Select(tag => new GetTaskByIdTagResponse(tag.Id, tag.Name, tag.Color))
                        .ToList(),
                    task.Comments.Count,
                    task.Attachments.Count))
            .FirstOrDefaultAsync(cancellationToken);

        return task is null ? TaskErrors.NotFound : task;
    }
}
