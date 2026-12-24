# Daily Task Manager

A learning **template project**: an ASP.NET Core **Minimal API** built with **Vertical Slice Architecture** and
**CQRS**, with a **Vue 3.5** single-page app living **inside the same web project**.

The app manages daily work: projects, tasks (as a list or a Kanban view), tags, comments, attachments, a dashboard and
live notifications. The frontend is designed to use almost every Vue feature.

> 🚧 **Work in progress.** The project is built step by step, one small phase at a time.
> See [PLAN.md](PLAN.md) for the phases and which ones are done.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | .NET 11, ASP.NET Core Minimal API |
| Architecture | Vertical Slice Architecture + CQRS |
| CQRS | Own `ICommand` / `IQuery` + handlers, **injected directly** into endpoints (no MediatR, no dispatcher) |
| Cross-cutting | Validation + logging decorators, applied with an own `Decorate()` helper (no Scrutor) |
| Errors | Result pattern → ProblemDetails (RFC 9457) |
| Database | SQLite + EF Core |
| Logging | Serilog (console + daily log files) |
| Auth | ASP.NET Core Identity (users) + JWT bearer tokens |
| API docs | OpenAPI + Scalar UI |
| Frontend | Vue 3.5 + TypeScript + Vite + Vue Router + Pinia |
| Tests | xUnit + `WebApplicationFactory` |

---

## Project structure

The solution is flat: no `src/`, `tests/`, `backend/` or `frontend/` folders.

```
VUE_VSA_CQRS_MinimalAPI/
├── DailyTaskManager.slnx
├── README.md · PLAN.md · REQUIREMENTS.md · ARCHITECTURE.md · AGENTS.md · CLAUDE.md
│
├── DailyTaskManager.Web/            ← ONE project: the API + the Vue app
│   ├── Program.cs                   ← app startup
│   ├── Features/                    ← vertical slices, one folder per use case
│   │   ├── Projects/                   e.g. CreateProject/, GetProjects/
│   │   └── Tasks/ · Tags/ · Comments/ · Attachments/ · Dashboard/ · Auth/ · Notifications/
│   ├── Common/                      ← generic building blocks, no business logic
│   │   ├── Results/                    Result<T>, Error, ToHttpResult()
│   │   ├── Cqrs/                       ICommand, IQuery, handlers, decorators, AddCqrs()
│   │   ├── Endpoints/                  endpoint auto-registration
│   │   ├── Errors/ · Diagnostics/      global exception handler, correlation id
│   │   ├── RateLimiting/               login/register attempts per IP (429)
│   │   └── Auth/                       JWT, current user
│   ├── Domain/                      ← entities: ApplicationUser, Project, TaskItem, Tag, Comment, Attachment
│   ├── Infrastructure/              ← database (EF Core + SQLite), live notifications
│   ├── ClientApp/                   ← the Vue 3.5 app (TypeScript, Vite)
│   └── wwwroot/                     ← built Vue files, served by the API in production
│
└── DailyTaskManager.Web.Tests/      ← integration tests
```

### What lives where

| Folder | Purpose | Rule |
|---|---|---|
| `Features/` | One folder per use case, one file per part: request, validator, handler, response, endpoint | Slices never call each other |
| `Common/` | Small generic pieces every slice uses | No business words ("Project", "Task") |
| `Domain/` | The entities and their relations | No HTTP, no EF Core attributes |
| `Infrastructure/` | Talks to the outside world: database, files, real-time | Knows nothing about slices |
| `ClientApp/` | The Vue app | Talks to the API only over HTTP (`/api/...`) |

Dependency direction: `Features → Common, Domain, Infrastructure`. Never the reverse.

---

## How a request flows

```
HTTP request  →  Endpoint (Minimal API)
              →  injected handler, wrapped by decorators:
                    LoggingDecorator → ValidationDecorator → Handler (business logic, EF Core)
              ←  Result<T>
              ←  ToHttpResult():  success → 200 / 201 / 204
                                  failure → ProblemDetails 400 / 401 / 404 / 409
```

### A slice = a folder

```
Features/Projects/CreateProject/
  CreateProjectCommand.cs            the request
  CreateProjectCommandValidator.cs   the rules
  CreateProjectCommandHandler.cs     the logic
  CreateProjectResponse.cs           what the client gets back
  CreateProjectEndpoint.cs           maps POST /api/projects and calls the handler
```

---

## Frontend inside the API

The Vue app lives in `DailyTaskManager.Web/ClientApp`, so the whole application is **one project**.

| | What happens |
|---|---|
| **Development** | `dotnet run` starts the API and launches the Vite dev server through SpaProxy. Vite forwards `/api` calls to the API. |
| **Production** | `dotnet publish` builds the Vue app into `wwwroot`. The API serves it, so you deploy **one** app on **one** port. |

---

## Getting started

### Requirements
- .NET SDK 11
- Node.js 20.19+ or 22.12+ (developed with Node 24)

### Run

From the solution folder, once after cloning (installs the local `dotnet-ef` tool):

```powershell
dotnet tool restore
```

Then:

```powershell
dotnet run --project DailyTaskManager.Web
```

The API listens on `http://localhost:5200`. In Development, open the interactive API docs at
`http://localhost:5200/scalar`. The health check is at `http://localhost:5200/health`.
In Development the SQLite database (`DailyTaskManager.Web/dailytasks.db`) is created and migrated automatically on
start and filled with demo data; delete the file to start again with fresh demo data.
Demo logins: `demo@dailytasks.local` / `Demo123!` (normal user) · `admin@dailytasks.local` / `Admin123!` (Admin role).
Logs are written to the console and to `DailyTaskManager.Web/logs/log-YYYYMMDD.txt` (one file per day, 14 kept).
Every response has an `X-Correlation-Id` header; search the log file for it to see everything that request did.

### Build and test

```powershell
dotnet build DailyTaskManager.slnx
dotnet test
```

---

## Documentation

| File | Contents |
|---|---|
| [PLAN.md](PLAN.md) | The build phases and their progress |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Decisions, functional and non-functional requirements, out of scope |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Architecture in depth: slices, CQRS, errors, data, auth, frontend |
| [AGENTS.md](AGENTS.md) | Instructions for AI coding assistants working on this project |
