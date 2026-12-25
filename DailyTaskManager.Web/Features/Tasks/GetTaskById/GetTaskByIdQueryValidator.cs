using FluentValidation;

namespace DailyTaskManager.Web.Features.Tasks.GetTaskById;

public sealed class GetTaskByIdQueryValidator : AbstractValidator<GetTaskByIdQuery>
{
    public GetTaskByIdQueryValidator()
    {
        RuleFor(query => query.TaskId).NotEmpty();
    }
}
