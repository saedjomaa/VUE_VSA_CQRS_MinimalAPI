# Daily Task Manager

A learning **template project**: an ASP.NET Core **Minimal API** built with **Vertical Slice Architecture** and
**CQRS**, with a **Vue 3.5** single-page app living **inside the same web project**.

The app manages daily work: projects, tasks (as a list or a Kanban view), tags, comments, attachments, a dashboard and
live notifications. The frontend is designed to use most Vue features, each one where it is really needed.

It was built step by step, in small phases: see [PLAN.md](PLAN.md). New here? Go to [Getting started](#getting-started),
then use the [feature map](#feature-map) to find each idea in the code.

---

## Screenshots

**Dashboard**

![Dashboard: overdue and due tasks, tasks by status and priority, project progress](docs/screenshots/dashboard.jpg)

**A project's tasks as a Kanban view**

![Kanban view with the columns To do, In progress and Done](docs/screenshots/kanban.jpg)

**A task's comments, dark theme**

![Task page in the dark theme, Comments tab](docs/screenshots/task-dark.jpg)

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
│   │   └── Tasks/ · Tags/ · Comments/ · Attachments/ · Dashboard/ · Auth/ · Admin/ · Notifications/
│   ├── Common/                      ← generic building blocks, no business logic
│   │   ├── Results/                    Result<T>, Error, ToHttpResult()
│   │   ├── Cqrs/                       ICommand, IQuery, handlers, decorators, AddCqrs()
│   │   ├── Endpoints/                  endpoint auto-registration
│   │   ├── Errors/ · Diagnostics/      global exception handler, correlation id
│   │   ├── Paging/                     PagedResponse<T>
│   │   ├── RateLimiting/               login/register attempts per IP (429)
│   │   └── Auth/                       JWT, current user
│   ├── Domain/                      ← entities: ApplicationUser, Project, TaskItem, Tag, Comment, ...
│   ├── Infrastructure/              ← database (EF Core + SQLite), files, live notifications
│   ├── ClientApp/                   ← the Vue 3.5 app (TypeScript, Vite)
│   └── wwwroot/                     ← built Vue files, served by the API in production
│
├── DailyTaskManager.Web.Tests/      ← integration tests
└── docs/screenshots/                ← the pictures in this file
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
                                  failure → ProblemDetails 400 / 401 / 403 / 404 / 409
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
- Node.js 22.18+ or 24.12+

### Run in development

From the solution folder, once after cloning (installs the local `dotnet-ef` tool):

```powershell
dotnet tool restore
```

Then:

```powershell
dotnet run --project DailyTaskManager.Web
```

Or open `DailyTaskManager.slnx` in Visual Studio and press F5. The first build also installs the npm packages, so it
takes longer. The browser opens at the API's address and moves to the Vue app as soon as Vite is ready.

| Address | What |
|---|---|
| `http://localhost:5173` | The Vue app (Vite) |
| `http://localhost:5200/scalar` | Interactive API docs |
| `http://localhost:5200/health` | Health check |

| Demo login | Password | Role |
|---|---|---|
| `demo@dailytasks.local` | `Demo123!` | Normal user, with demo projects and tasks |
| `admin@dailytasks.local` | `Admin123!` | Admin: also sees the Users page |

- **Database:** `DailyTaskManager.Web/dailytasks.db` (SQLite) is created, migrated and filled with demo data on start.
  Stop the app and delete the file to start again with fresh demo data.
- **Logs:** the console and `DailyTaskManager.Web/logs/log-YYYYMMDD.txt` (one file per day, 14 kept). Every response has
  an `X-Correlation-Id` header; search the log file for it to see everything that request did.

### Build and test

```powershell
dotnet build DailyTaskManager.slnx
dotnet test
```

For the Vue app, from `DailyTaskManager.Web/ClientApp`:

```powershell
npm run lint
npm run format
npm run build
```

### Publish

Run these from the solution folder. The first one builds the API and the Vue app into one folder:

```powershell
dotnet publish DailyTaskManager.Web -c Release -o ../DailyTaskManager-publish
```

Outside Development the app does not create the database, add demo data or show Scalar. Create the database yourself:

```powershell
dotnet ef database update --project DailyTaskManager.Web --connection "Data Source=$PWD\..\DailyTaskManager-publish\dailytasks.db" -- --environment Production
```

Then start it from its own folder. It refuses to start without a signing key for the login tokens; keep the real key
out of the source code:

```powershell
cd ../DailyTaskManager-publish
$env:Jwt__SigningKey = "<your own long random text, at least 32 characters>"
$env:ASPNETCORE_URLS = "http://localhost:5300"
./DailyTaskManager.Web.exe
```

The API and the Vue app are now both at `http://localhost:5300`. On a real server, use HTTPS.

---

## Feature map

Where to find each idea in the code. The files have comments that explain it.

### Vue

| Feature | Where to look |
|---|---|
| `ref`, `computed`, `watch` | [ProjectTasksTab.vue](DailyTaskManager.Web/ClientApp/src/features/projects/ProjectTasksTab.vue) |
| `reactive` (a form object) | [TaskForm.vue](DailyTaskManager.Web/ClientApp/src/features/tasks/TaskForm.vue) |
| `shallowRef` | [useApi.ts](DailyTaskManager.Web/ClientApp/src/composables/useApi.ts) |
| Props and events (`defineProps`, `defineEmits`) | [BasePager.vue](DailyTaskManager.Web/ClientApp/src/components/BasePager.vue) |
| `defineModel` (own `v-model`) | [BaseInput.vue](DailyTaskManager.Web/ClientApp/src/components/inputs/BaseInput.vue), [BaseModal.vue](DailyTaskManager.Web/ClientApp/src/components/BaseModal.vue), [TagPicker.vue](DailyTaskManager.Web/ClientApp/src/features/tags/TagPicker.vue) |
| Slots | [BaseCard.vue](DailyTaskManager.Web/ClientApp/src/components/BaseCard.vue), [BaseModal.vue](DailyTaskManager.Web/ClientApp/src/components/BaseModal.vue) |
| Generic component + typed scoped slots (`defineSlots`) | [DataTable.vue](DailyTaskManager.Web/ClientApp/src/components/DataTable.vue) |
| `useId` (label and input pairs) | [BaseField.vue](DailyTaskManager.Web/ClientApp/src/components/inputs/BaseField.vue) |
| `useTemplateRef` + `defineExpose` | [BaseInput.vue](DailyTaskManager.Web/ClientApp/src/components/inputs/BaseInput.vue), [TagForm.vue](DailyTaskManager.Web/ClientApp/src/features/tags/TagForm.vue) |
| `nextTick` | [BaseModal.vue](DailyTaskManager.Web/ClientApp/src/components/BaseModal.vue) |
| `<Teleport>` | [BaseModal.vue](DailyTaskManager.Web/ClientApp/src/components/BaseModal.vue), [App.vue](DailyTaskManager.Web/ClientApp/src/App.vue) |
| `<TransitionGroup>` | [ToastContainer.vue](DailyTaskManager.Web/ClientApp/src/components/ToastContainer.vue) |
| `<component :is>` (List / Kanban) | [ProjectTasksTab.vue](DailyTaskManager.Web/ClientApp/src/features/projects/ProjectTasksTab.vue) |
| `<KeepAlive>` + `onActivated` | [TaskDetailsPage.vue](DailyTaskManager.Web/ClientApp/src/features/tasks/TaskDetailsPage.vue), [TaskComments.vue](DailyTaskManager.Web/ClientApp/src/features/comments/TaskComments.vue) |
| `<Suspense>` + `defineAsyncComponent` | [DashboardPage.vue](DailyTaskManager.Web/ClientApp/src/features/dashboard/DashboardPage.vue), [DashboardStats.vue](DailyTaskManager.Web/ClientApp/src/features/dashboard/DashboardStats.vue) |
| `onErrorCaptured` | [ErrorBoundary.vue](DailyTaskManager.Web/ClientApp/src/components/ErrorBoundary.vue) |
| `provide` / `inject` with `InjectionKey` | [useTheme.ts](DailyTaskManager.Web/ClientApp/src/composables/useTheme.ts), [toast.ts](DailyTaskManager.Web/ClientApp/src/plugins/toast.ts) |
| Plugin (`app.use`) | [toast.ts](DailyTaskManager.Web/ClientApp/src/plugins/toast.ts), [main.ts](DailyTaskManager.Web/ClientApp/src/main.ts) |
| Own directive (`v-focus`) | [focus.ts](DailyTaskManager.Web/ClientApp/src/directives/focus.ts) |
| Composables | [useApi.ts](DailyTaskManager.Web/ClientApp/src/composables/useApi.ts), [useDebounce.ts](DailyTaskManager.Web/ClientApp/src/composables/useDebounce.ts), [usePagination.ts](DailyTaskManager.Web/ClientApp/src/composables/usePagination.ts) |
| `onWatcherCleanup`, `MaybeRefOrGetter` + `toValue` | [useDebounce.ts](DailyTaskManager.Web/ClientApp/src/composables/useDebounce.ts) |
| `onUnmounted` (closing what you opened) | [useEventSource.ts](DailyTaskManager.Web/ClientApp/src/composables/useEventSource.ts) |
| `v-bind()` in CSS | [ProjectDetailsPage.vue](DailyTaskManager.Web/ClientApp/src/features/projects/ProjectDetailsPage.vue), [TagChips.vue](DailyTaskManager.Web/ClientApp/src/features/tags/TagChips.vue) |
| `:slotted()` and `:deep()` in scoped CSS | [BaseField.vue](DailyTaskManager.Web/ClientApp/src/components/inputs/BaseField.vue), [AuthCard.vue](DailyTaskManager.Web/ClientApp/src/features/auth/AuthCard.vue) |
| Router: lazy pages, nested routes, guard, 404 | [index.ts](DailyTaskManager.Web/ClientApp/src/router/index.ts) |
| `onBeforeRouteLeave` (unsaved text) | [TaskDetailsPage.vue](DailyTaskManager.Web/ClientApp/src/features/tasks/TaskDetailsPage.vue) |
| Filters kept in the URL | [useProjectFilters.ts](DailyTaskManager.Web/ClientApp/src/features/projects/useProjectFilters.ts), [projectFilters.ts](DailyTaskManager.Web/ClientApp/src/features/projects/projectFilters.ts) |
| Pinia store + `storeToRefs` | [auth.ts](DailyTaskManager.Web/ClientApp/src/stores/auth.ts), [App.vue](DailyTaskManager.Web/ClientApp/src/App.vue) |

### Frontend and API together

| Idea | Vue | API |
|---|---|---|
| Typed API calls and one error shape | [http.ts](DailyTaskManager.Web/ClientApp/src/api/http.ts), [apiError.ts](DailyTaskManager.Web/ClientApp/src/api/apiError.ts) | [ResultExtensions.cs](DailyTaskManager.Web/Common/Results/ResultExtensions.cs) |
| Session: token in memory + HttpOnly refresh cookie | [auth.ts](DailyTaskManager.Web/ClientApp/src/stores/auth.ts) | [AuthSessionService.cs](DailyTaskManager.Web/Common/Auth/AuthSessionService.cs), [RefreshTokenCookie.cs](DailyTaskManager.Web/Common/Auth/RefreshTokenCookie.cs) |
| Live notifications (Server-Sent Events) | [useEventSource.ts](DailyTaskManager.Web/ClientApp/src/composables/useEventSource.ts), [useNotifications.ts](DailyTaskManager.Web/ClientApp/src/features/notifications/useNotifications.ts) | [NotificationHub.cs](DailyTaskManager.Web/Infrastructure/Notifications/NotificationHub.cs) |
| File upload and download | [TaskAttachments.vue](DailyTaskManager.Web/ClientApp/src/features/attachments/TaskAttachments.vue), [files.ts](DailyTaskManager.Web/ClientApp/src/utils/files.ts) | [LocalFileStorage.cs](DailyTaskManager.Web/Infrastructure/Storage/LocalFileStorage.cs) |
| Admin-only page | [AdminUsersPage.vue](DailyTaskManager.Web/ClientApp/src/features/admin/AdminUsersPage.vue) | [Policies.cs](DailyTaskManager.Web/Common/Auth/Policies.cs) |

### .NET

| Idea | Where to look |
|---|---|
| A complete slice | [CreateProject/](DailyTaskManager.Web/Features/Projects/CreateProject/) |
| Handlers found and registered automatically | [CqrsServiceCollectionExtensions.cs](DailyTaskManager.Web/Common/Cqrs/CqrsServiceCollectionExtensions.cs) |
| Decorators without Scrutor | [DecorateExtensions.cs](DailyTaskManager.Web/Common/Cqrs/DecorateExtensions.cs), [ValidationDecorator.cs](DailyTaskManager.Web/Common/Cqrs/ValidationDecorator.cs), [LoggingDecorator.cs](DailyTaskManager.Web/Common/Cqrs/LoggingDecorator.cs) |
| Endpoints found and mapped automatically | [EndpointExtensions.cs](DailyTaskManager.Web/Common/Endpoints/EndpointExtensions.cs) |
| Result pattern | [Result.cs](DailyTaskManager.Web/Common/Results/Result.cs), [Error.cs](DailyTaskManager.Web/Common/Results/Error.cs) |
| Unexpected errors, correlation id | [GlobalExceptionHandler.cs](DailyTaskManager.Web/Common/Errors/GlobalExceptionHandler.cs), [CorrelationIdMiddleware.cs](DailyTaskManager.Web/Common/Diagnostics/CorrelationIdMiddleware.cs) |
| Paged lists | [PagedResponse.cs](DailyTaskManager.Web/Common/Paging/PagedResponse.cs) |
| Rate limiting | [RateLimitingExtensions.cs](DailyTaskManager.Web/Common/RateLimiting/RateLimitingExtensions.cs) |
| Demo data | [DemoDataSeeder.cs](DailyTaskManager.Web/Infrastructure/Data/DemoDataSeeder.cs) |
| Vue inside the project (SpaProxy, publish) | [DailyTaskManager.Web.csproj](DailyTaskManager.Web/DailyTaskManager.Web.csproj), [Program.cs](DailyTaskManager.Web/Program.cs) |

---

## Documentation

| File | Contents |
|---|---|
| [PLAN.md](PLAN.md) | The build phases and their progress |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Decisions, functional and non-functional requirements, out of scope |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Architecture in depth: slices, CQRS, errors, data, auth, frontend |
| [AGENTS.md](AGENTS.md) | Instructions for AI coding assistants working on this project |
