using DailyTaskManager.Web.Common.Cqrs;

namespace DailyTaskManager.Web.Features.Tasks.GetTaskById;

/// <summary>The request of GET /api/tasks/{id}: the id from the route.</summary>
public sealed record GetTaskByIdQuery(Guid TaskId) : IQuery<GetTaskByIdResponse>;
