# Daily Task Manager — Requirements

## Purpose
A learning **template project**: a .NET 11 Minimal API built with Vertical Slice Architecture and CQRS, with a
Vue 3.5 frontend **inside the same project**. The frontend should exercise almost every Vue feature.

## Decisions
| Topic | Decision |
|---|---|
| Name | Daily Task Manager (`DailyTaskManager`) |
| Backend | .NET 11, ASP.NET Core Minimal API |
| Architecture | Vertical Slice Architecture (one folder per use case, one file per part — like the Carter template) |
| CQRS | Own `ICommand`/`IQuery` + handlers, **injected directly into endpoints** — no dispatcher, **no MediatR** |
| Endpoint discovery | Own `IEndpoint` + `AddEndpoints()`/`MapEndpoints()` — **no Carter** |
| Decorators | Validation + logging decorators, applied with our **own small `Decorate()` helper** — **no Scrutor** |
| Database | SQLite + EF Core |
| Logging | Serilog: Console + daily files in `logs/` (14 kept) + request logging, configured in `appsettings.json`; a correlation id per request (logs, `X-Correlation-Id` header, ProblemDetails) |
| Authentication | ASP.NET Core Identity (core only: `UserManager`, no Identity UI/`MapIdentityApi`) + JWT; register/login are our own slices |
| Roles | One `Admin` role (phases 16a–16c) for user management; roles travel in the JWT |
| Frontend | Vue 3.5 + TypeScript + Vite + Vue Router + Pinia |
| Languages | English only. Multi-language (vue-i18n, Arabic/RTL) was removed by the user in phase 36 |
| Structure | Vue lives **inside** the web project (`DailyTaskManager.Web/ClientApp`) — workplace rule |
| Folder layout | Flat: no `src/`, `tests/`, `backend/` or `frontend/` folders |

## Environment
.NET SDK 11.0.100 · Node.js v24.18.0 · npm 11.16.0 · Vue 3.5.47

## Functional requirements

### Users and authentication
- A visitor can register with name, email and password.
- A user can log in and receives a JWT.
- Every page except Login and Register requires a logged-in user.
- A user only sees their own data.

### Administration (Admin role)
- One role, **Admin**, for managing user accounts (not their data). Normal users have no role.
- An admin can list all users (name, email, registration date, locked or not) and unlock a locked account.
- A logged-in user without the Admin role gets **403 Forbidden** on admin endpoints; the admin page is hidden from them.

### Projects
- Create, edit, delete and archive a project (name, description, color).
- List projects with search, sorting and paging.
- View one project with its tasks.

### Tasks
- Create, edit and delete a task inside a project (title, description, priority, due date, tags).
- Task status: **Todo → In Progress → Done**.
- Change the status of a task.
- Filter tasks by status, priority, tag and due date.
- Switch between a list and a Kanban view (cards with Edit and Delete, no drag & drop).

### Tags
- Create and delete tags; attach tags to tasks.

### Comments
- Add and delete comments on a task; list them.

### Attachments
- Upload files to a task (at most 10 MB each), list, download and delete them.

### Dashboard
- Show statistics: tasks per status, overdue tasks, tasks due today, projects count.

### Live notifications
- When a task is created, changes status or gets a comment, the user sees a live notification (Server-Sent Events).

### User interface
- Light and dark theme.
- Toast messages for success and errors.
- Friendly error page and 404 page.

## Non-functional requirements
- `dotnet run` starts everything (API + Vue dev server via SpaProxy).
- `dotnet publish` produces **one** deployable app; the API serves the built Vue files from `wwwroot`.
- Errors are returned as ProblemDetails (RFC 9457).
- Validation errors are returned with field names so the UI can show them next to the inputs.
- API documentation through OpenAPI + Scalar UI at `/scalar`.
- Integration tests for the backend.
- The code is written to be **read and learned from**: small files, clear names, short comments where useful.

## Out of scope
- Teams, sharing projects between users, roles other than Admin, fine-grained permissions; admins seeing or
  editing other users' projects and tasks.
- Email sending, password reset.
- Cloud deployment.
