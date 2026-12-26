# Daily Task Manager — Architecture

## Big picture

```
                 Browser
                    │
        ┌───────────┴────────────┐
        │  DailyTaskManager.Web  │   one ASP.NET Core project
        │                        │
        │  /api/*  → Minimal API │   Features (slices) → injected Handlers → EF Core → SQLite
        │  /*      → Vue app     │   dev: SpaProxy → Vite (5173)   publish: wwwroot/index.html
        └────────────────────────┘
```

- **Development:** `dotnet run` starts the API on `http://localhost:5200` and SpaProxy launches the Vite dev server
  on `http://localhost:5173`. Vite proxies every `/api` request back to the API.
  SpaProxy is switched on by `ASPNETCORE_HOSTINGSTARTUPASSEMBLIES` in `launchSettings.json` (so never in tests or
  production): the API's `/` shows a "launching" page, then redirects to Vite. Scalar stays at `:5200/scalar`.
- **Production:** `dotnet publish` runs `npm ci` + `npm run build` (`ClientApp/dist`) and publishes `dist` as
  `wwwroot/`; the source `wwwroot` stays empty. The API serves static files and falls back to `index.html` for
  any other route, so the Vue router handles it. Unknown `/api/...` routes have their own fallback: a 404
  ProblemDetails, never `index.html`.
- **csproj:** `ClientApp/**` is not Content (never copied to `bin` or publish as-is); `node_modules` and `dist` are
  hidden. The first Debug build after cloning runs `npm install` if `node_modules` is missing.
- **Theme:** every color is a CSS variable in `ClientApp/src/assets/base.css`. The OS setting picks light/dark;
  `<html data-theme="light|dark">` forces one: set by `composables/useTheme.ts` (the header button) and kept in localStorage. Components use `var(--color-...)`, never fixed colors.

## Folder layout

```
VUE_VSA_CQRS_MinimalAPI/
├── DailyTaskManager.slnx
├── PLAN.md · REQUIREMENTS.md · ARCHITECTURE.md · AGENTS.md
├── DailyTaskManager.Web/
│   ├── Program.cs
│   ├── Common/
│   │   ├── Cqrs/            ICommand, IQuery, handlers, decorators, Decorate(), AddCqrs()
│   │   ├── Endpoints/       IEndpoint, AddEndpoints(), MapEndpoints() (own code, no Carter)
│   │   ├── Errors/          GlobalExceptionHandler (unexpected exceptions → 500 ProblemDetails)
│   │   ├── Results/         Result<T>, Error, ToHttpResult()
│   │   ├── Paging/          PagedResponse<T>, ToPagedResponseAsync()
│   │   └── Auth/            JwtOptions, TokenService, ICurrentUser
│   ├── Domain/              ApplicationUser, Project, TaskItem, Tag, Comment, Attachment
│   ├── Infrastructure/
│   │   ├── Data/            AppDbContext, configurations, migrations, seed
│   │   ├── Storage/         IFileStorage + LocalFileStorage (attachment files on disk, "FileStorage:RootPath")
│   │   └── Notifications/   NotificationHub (SSE)
│   ├── Features/
│   │   │                    (one sub-folder per slice, e.g. Projects/CreateProject/, see Features/README.md)
│   │   ├── Server/          GetServerTime (first, smallest slice)
│   │   ├── Auth/            Register, Login, GetCurrentUser (+ AuthErrors)
│   │   ├── Admin/           GetUsers, UnlockUser (+ AdminErrors)
│   │   ├── Projects/        CreateProject, UpdateProject, DeleteProject, ArchiveProject, RestoreProject,
│   │   │                    GetProjects, GetProjectById (+ ProjectRules, ProjectErrors shared inside the feature)
│   │   ├── Tasks/           CreateTask, UpdateTask, DeleteTask, ChangeTaskStatus, GetTasksByProject, GetTaskById
│   │   │                    (+ TaskRules, TaskErrors shared inside the feature)
│   │   ├── Tags/            CreateTag, DeleteTag, GetTags (+ TagErrors)
│   │   ├── Comments/        AddComment, DeleteComment, GetComments (+ CommentErrors)
│   │   ├── Attachments/     UploadAttachment, DownloadAttachment, DeleteAttachment, GetAttachments (+ AttachmentErrors)
│   │   ├── Dashboard/       GetDashboardStats
│   │   └── Notifications/   StreamNotifications
│   ├── ClientApp/           Vue 3.5 + TypeScript + Vite
│   └── wwwroot/             built Vue files (publish output)
└── DailyTaskManager.Web.Tests/   xUnit v3 + WebApplicationFactory (integration tests)
    ├── Infrastructure/      DailyTaskManagerFactory (app + temp SQLite), TestUsers (logged-in clients)
    └── Features/<Area>/     one test class per feature, same folders as the web project
```

Tests call the API over HTTP like a real client and read the web project's own response records. Each test
class gets its own app and empty database (`IClassFixture<DailyTaskManagerFactory>`); each test logs in as a new
user, so tests never depend on each other. `global.json` turns on Microsoft.Testing.Platform for `dotnet test`.

## Vertical Slice Architecture

Code is organized **by feature**, not by technical layer. Each use case is **one folder** in `Features/<Area>/`,
with **one file per part** (same layout as the Carter template):

```
Features/Projects/CreateProject/
  CreateProjectCommand.cs            public sealed record CreateProjectCommand(...) : ICommand<CreateProjectResponse>;
  CreateProjectCommandValidator.cs   AbstractValidator<CreateProjectCommand>
  CreateProjectCommandHandler.cs     ICommandHandler<CreateProjectCommand, CreateProjectResponse>   ← the business logic
  CreateProjectResponse.cs           public sealed record CreateProjectResponse(...);
  CreateProjectEndpoint.cs           IEndpoint, maps POST /api/projects
```

Type names are unique (`CreateProjectResponse`, not `Response`), so OpenAPI schema names and log lines need no
extra code. Namespace = folder (`DailyTaskManager.Web.Features.Projects.CreateProject`).

### Rules
1. One use case = one folder; one part (command, validator, handler, response, endpoint) = one file.
2. Slices never call each other. Shared generic code goes to `Common/`, entities to `Domain/`.
3. `Common/` contains no business words (no "Project", no "Task").
4. Dependency direction: `Features → Common, Domain, Infrastructure`. Never the reverse.
5. Endpoints are thin: they bind the request, call their injected handler, and turn the `Result` into an HTTP response.

## CQRS

| | Command | Query |
|---|---|---|
| Purpose | Changes data | Reads data |
| Interface | `ICommand<TResult>` | `IQuery<TResult>` |
| Handler | `ICommandHandler<TCommand, TResult>` | `IQueryHandler<TQuery, TResult>` |
| EF Core | tracked entities, `SaveChangesAsync` | `AsNoTracking()`, project straight to DTOs |

### Request flow

```
HTTP request
   → Endpoint (Minimal API)
   → injected ICommandHandler / IQueryHandler   (DI hands over the handler already wrapped:)
   → LoggingDecorator
   → ValidationDecorator   (FluentValidation; failure → Result.Failure)
   → Handler               (business logic, EF Core)
   ← Result<T>
   ← ToHttpResult()        (success → 200/201/204, failure → ProblemDetails 400/401/404/409)
```

- **No dispatcher and no MediatR.** Each endpoint asks DI for its handler directly, e.g.
  `ICommandHandler<CreateProjectCommand, CreateProjectResponse> handler`. Handlers are found by **assembly scanning** in `AddCqrs()`.
- Decorators wrap handlers to add cross-cutting behavior without touching the handlers. They are applied with our
  own small `Decorate()` helper (no Scrutor), so DI returns `Logging → Validation → Handler`.
- `AddCqrs()` does it all: registers handlers, registers FluentValidation validators, then applies the decorators.
  Each `Decorate()` call wraps the previous one, so the decorator registered **last** runs **first**.
- Validation error field names are camelCase (`timeZone`), matching the JSON.

## Errors: Result pattern
- Expected failures (not found, validation, conflict, unauthorized) are **returned** as `Result.Failure(Error)`,
  not thrown.
- Unexpected failures (bugs, the database is down) are exceptions, caught by `GlobalExceptionHandler`
  (`IExceptionHandler` + `app.UseExceptionHandler()`), logged with the full stack trace, and returned as a safe
  500 ProblemDetails without internal details.
- `LoggingDecorator` logs every command/query: `Handling X` → `Handled X in N ms` (info) or
  `X failed ...: code - description` (warning).

## Domain

```
User 1 ──── * Project 1 ──── * TaskItem * ──── * Tag
  │                              │  │                ▲
  │                              │  └── 1 ── * Attachment
  │                              └───── 1 ── * Comment
  ├───────────── 1 ── * Comment (author)       │
  └───────────── 1 ── * Tag (owner) ───────────┘
```

| Entity | Key fields | Behavior |
|---|---|---|
| `ApplicationUser` | `IdentityUser<Guid>` + FullName, CreatedAtUtc (UserName = Email, normalized) | `Create`, `NormalizeEmail` |
| `Project` | OwnerId, Name, Description, Color, IsArchived | `Create`, `Update`, `Archive`, `Restore` |
| `TaskItem` | ProjectId, Title, Status, Priority, DueDate, CompletedAtUtc | `Create`, `Update`, `ChangeStatus`, `SetTags`, `IsOverdue` |
| `Tag` | OwnerId, Name, Color | `Create` |
| `Comment` | TaskItemId, AuthorId, Text | `Create` |
| `Attachment` | TaskItemId, FileName, ContentType, SizeBytes, StoredFileName | `Create` |

Style (same as the Carter template):
- **Rich entities:** private constructor, private setters, a static `Create()` factory and behavior methods.
  An entity can only be changed through its methods, so it is always valid.
- **Guards** (`ArgumentException.ThrowIf...`) protect invariants. User input is validated earlier by the slice's
  FluentValidation validator, so a guard firing means a bug, not bad input.
- `MaximumXxxLength` constants are shared by guards, validators and EF configurations.
- Ids are `Guid.CreateVersion7()` (time-ordered, good for database indexes).
- Times are `DateTime` in **UTC** (`...AtUtc`), passed in from `TimeProvider`; due dates are `DateOnly`.
  Not `DateTimeOffset`: SQLite cannot sort or compare it in queries.
- Collections are private `List<T>` fields exposed as `IReadOnlyCollection<T>`.
- The task entity is `TaskItem`, not `Task`, to avoid clashing with `System.Threading.Tasks.Task`.

## Data
- EF Core with SQLite. Connection string `ConnectionStrings:Database` in `appsettings.json`
  (`Data Source=dailytasks.db;Foreign Keys=True`); a relative path is resolved against the project folder.
- `AppDbContext` (`Infrastructure/Data`) is used **directly** by handlers: no repositories, no extra interface.
- One `IEntityTypeConfiguration<T>` per entity in `Infrastructure/Data/Configurations`, loaded with
  `ApplyConfigurationsFromAssembly`. Lengths come from the entities' `MaximumXxxLength` constants.

| Table | Notes |
|---|---|
| `AspNetUsers` | Identity's user table (default name kept) + `FullName`, `CreatedAtUtc`; unique `UserNameIndex`, `EmailIndex` |
| `AspNetRoles` · `AspNetUserRoles` | roles (unique `RoleNameIndex`) and the user ↔ role join table, key (`UserId`, `RoleId`); added by migration `AddRoles` |
| `AspNetUserClaims` · `AspNetRoleClaims` · `AspNetUserLogins` · `AspNetUserTokens` | Identity's other tables (`AppDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>`); unused for now |
| `Projects` | FK `OwnerId` → AspNetUsers (cascade); `Project.Tasks` → Tasks (cascade) |
| `Tasks` | enums stored as numbers; index (`ProjectId`, `Status`) for listing a project's tasks, also by status |
| `TaskItemTags` | join table of the many-to-many, columns (`TaskItemId`, `TagId`), no C# class |
| `Tags` | FK `OwnerId` → AspNetUsers (cascade); unique (`OwnerId`, `Name`) |
| `Comments` | FK `TaskItemId` (cascade), FK `AuthorId` → AspNetUsers (**restrict**); index (`TaskItemId`, `CreatedAtUtc`) |
| `Attachments` | FK `TaskItemId` (cascade); unique `StoredFileName` |

- `/health` includes a `database` check (`AddDbContextCheck<AppDbContext>`).
- Migrations live in `Infrastructure/Data/Migrations` and are created with the **local** `dotnet-ef` tool
  (`dotnet-tools.json` at the solution root). In Development, `MigrateDatabaseAsync()` applies them at startup;
  in production they should be applied on purpose by a deployment step.
- **Demo data** (`DemoDataSeeder`, Development only) is added with EF Core's `UseAsyncSeeding`/`UseSeeding`, which
  EF Core calls right after migrating. It runs only when the database has no users, builds entities through their
  `Create()` methods (the demo user's Identity fields are filled by hand: the callback has no `UserManager`),
  and uses due dates relative to the local today (overdue, today, tomorrow, next week), so the demo never
  goes stale. Not `HasData`: that would freeze ids and dates inside a migration. The seeder has independent parts
  (admin, demo user's data), each checking whether it already exists, so a part added later also reaches an
  existing database. Logins: `demo@dailytasks.local` / `Demo123!` (normal user) and
  `admin@dailytasks.local` / `Admin123!` (Admin role).
- The database file (`dailytasks.db`, plus `-wal`/`-shm` while running) is created next to the project and is
  not source code: it can be deleted at any time and is rebuilt from the migrations on the next start.
- Every user-owned entity is filtered by the current user's id.

## Authentication
- JWT bearer tokens (`AddJwtAuthentication()` in `Common/Auth`). **Secure by default:** `MapEndpoints()` puts
  `.RequireAuthorization()` on the whole `/api` group; a public endpoint must opt out with `.AllowAnonymous()`
  (login, register, server time). Forgetting it therefore closes an endpoint instead of opening it.
- The bearer handler validates issuer, audience, signature (`SigningKey`) and lifetime (30 s clock skew) with the
  same `JwtOptions` that `TokenService` uses; `MapInboundClaims = false` keeps the short claim names (`sub`, `email`, `name`).
  Missing, expired or changed tokens → 401 ProblemDetails (`UseStatusCodePages`) with a `WWW-Authenticate: Bearer` header.
- **ASP.NET Core Identity, core only** (`AddUserIdentity()` in `Common/Auth`): `AddIdentityCore<ApplicationUser>()` +
  `AddEntityFrameworkStores<AppDbContext>()`. No cookies, no Identity UI, no `MapIdentityApi`, **no roles**.
  Our own slices (`Register`, `Login`) call `UserManager<ApplicationUser>`; the API hands out **JWTs** (phase 15).
- `ApplicationUser : IdentityUser<Guid>` (the usual name for the app's Identity user) keeps our `Create()`, `FullName` and `CreatedAtUtc`; `UserName` = `Email` = the
  lower-cased email. Inherited Identity properties have public setters (the trade-off of using Identity).
- `UserManager` hashes passwords (PBKDF2 + random salt), enforces the password rules (8+ chars, a digit and a
  lowercase letter), keeps emails unique and supports lockout (5 failed logins → 5 minutes). Never return the hash.
- `Register` returns 201; 409 `Auth.EmailTaken` for an existing email (also when two requests race: the unique
  `UserNameIndex` refuses the second); Identity's password messages become 400 validation errors on `password`.
- `Login` (`POST /api/auth/login`) returns `{ accessToken, expiresAtUtc, user }`. Unknown email and wrong password give the
  same 401 `Auth.InvalidCredentials` (no account guessing); every wrong password calls `AccessFailedAsync`, and a
  locked account gets 401 `Auth.LockedOut` even with the right password.
- `TokenService` (`Common/Auth`) signs a JWT with HMAC-SHA256: claims `sub` (user id), `email`, `name`, `jti`;
  issuer/audience/lifetime from the `Jwt` settings (`JwtOptions`, validated at startup). The signing key is a
  secret: only Development has one in `appsettings.Development.json`; elsewhere set `Jwt__SigningKey`.
- **Sessions (phase 33): access token in memory + refresh token in an HttpOnly cookie.**
  - Access token (JWT) lives **15 minutes** (`Jwt:ExpirationMinutes`); the Vue app keeps it only in the Pinia
    `auth` store (memory, never localStorage).
  - Refresh token: 32 random bytes, valid **7 days** (`Jwt:RefreshTokenDays`). Sent ONLY as cookie `dtm_refresh`:
    `HttpOnly; Secure; SameSite=Strict; Path=/api/auth` (`Common/Auth/RefreshTokenCookie`). The database keeps only
    its SHA-256 hash (`RefreshTokens` table, `Domain/RefreshToken`).
  - `AuthSessionService.IssueAsync` (used by Login and RefreshSession) creates both tokens and deletes the user's
    expired refresh tokens. Handlers return `SignedInSession`; the **endpoint** writes the cookie.
  - `POST /api/auth/refresh` (`RefreshSession`): **rotation**, the old token is revoked (`ReplacedByTokenId`) and a
    new one is set. A revoked token used again more than 30 s later = theft → every session of that user is
    revoked. Any failure → 401 `Auth.SessionExpired` + the cookie is deleted.
  - `POST /api/auth/logout` (`Logout`): revokes this browser's refresh token, deletes the cookie → 204, always.
  - The Vue app: `restoreSession()` at startup (survives a reload); on a 401 the axios interceptor refreshes ONCE
    (one shared refresh for parallel requests) and repeats the request.
- **Rate limiting** (`Common/RateLimiting`, built into ASP.NET Core): policy `auth` = 10 requests per minute per
  IP address on login and register; more → 429 ProblemDetails `RateLimit.Exceeded` with a `Retry-After` header.
  Lockout protects one account; rate limiting protects against one address trying many accounts.
- `ICurrentUser` (scoped, via `IHttpContextAccessor`) gives handlers the user id from the token's `sub` claim. Handlers
  never take a user id from the URL or body. `GET /api/auth/me` (`GetCurrentUser`) returns the logged-in user.
- Scalar: `BearerSecuritySchemeTransformer` adds the Bearer scheme to the OpenAPI document and a lock to every
  operation that needs a login; paste the `accessToken` from login into Scalar's auth field.
- **Roles (16a):** `AppDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>` +
  `.AddRoles<IdentityRole<Guid>>()`. One role, `Roles.Admin` (`Common/Auth/Roles.cs`). At login the user's roles are
  read once (`GetRolesAsync`) and written into the JWT as `role` claims (one per role); later requests trust the
  signed token, so a role change takes effect at the next refresh (at most 15 minutes). Login and `/api/auth/me` also return `roles` for the UI.
- **Admin endpoints (16b):** named policy `Policies.AdminOnly` (`RequireAuthenticatedUser` + `RequireRole(Roles.Admin)`),
  registered in `AddJwtAuthentication()`. Each admin slice (`Features/Admin/`, routes `admin/...`) adds
  `.RequireAuthorization(Policies.AdminOnly)` on top of the group's "logged in". The bearer handler's
  `RoleClaimType = "role"` makes `IsInRole` read the token's `role` claims.
  **401** = no valid token (who are you?) · **403** = valid token, missing role (not allowed).
  `GET /api/admin/users` lists accounts only (name, email, created, locked until, roles), never their data.
  `POST /api/admin/users/{id}/unlock` (16c) ends a lockout through `UserManager` (`SetLockoutEndDateAsync(null)` +
  `ResetAccessFailedCountAsync`) → 204, also when the user wasn't locked; unknown id → 404.
- The SSE stream uses the normal `Authorization: Bearer` header: the Vue client reads it with `fetch` (not
  `EventSource`, which cannot send headers), so the token never appears in a URL.
- All tabs share one refresh cookie, and each refresh token works once. The auth store refreshes inside
  `navigator.locks.request('refresh-session', ...)`: one tab at a time, so tabs that reconnect together stay logged in.

## Frontend (ClientApp)

```
ClientApp/src/
├── api/           typed API client (axios): http.ts, apiError.ts, types.ts, one module per feature (auth.ts, projects.ts, ...)
├── composables/   useApi (data = shallowRef), usePagination, useDebounce, useEventSource, useTheme (done)
├── stores/        Pinia setup stores: auth (done: user + in-memory access token), projects, ui
├── router/        index.ts (routes, RouteMeta, beforeEach guard), redirect.ts (safeRedirect)
├── components/    base components: BaseCard, BaseAlert, BaseModal, BasePager, ToastContainer, ErrorBoundary, ThemeToggle, DataTable (done; generic, types in dataTableColumn.ts), ...; PagePlaceholder (no longer used)
│   └── inputs/    BaseInput, BaseTextarea, BaseSelect, BaseFileInput; BaseField (their shared frame), fieldProps.ts (shared props)
├── features/      <feature>/<Name>Page.vue + its components: auth, dashboard, projects, tasks, tags, comments, attachments, admin, errors
├── utils/         dates.ts (formatDate and formatDateTime for moments; formatDay for calendar days), files.ts (formatSize, saveFile), serverSentEvents.ts (readServerSentEvents)
├── plugins/       toast.ts (done: createToast() plugin + useToast())
└── directives/    focus.ts (v-focus, done), v-click-outside
```

The frontend mirrors the backend: it is organized **by feature** too.

### Routing
- Every route is lazy-loaded (`component: () => import(...)`) and named (`router.push({ name: 'projects' })`).
- **Protected by default**, like the API: the `beforeEach` guard sends a logged-out user to
  `/login?redirect=<where they wanted to go>`. `meta.public` opens a page, `meta.guestOnly` sends logged-in users
  to the dashboard, `meta.requiresAdmin` needs the Admin role (otherwise → `/forbidden`). After login, `safeRedirect()` accepts only app paths.
- The guard only shapes the UI; the API's 401/403/404 remain the real protection.
- `App.vue` watches `isAuthenticated`: if the session ends while the user stays on a protected page, it goes to login.
- Route params reach pages as props (`props: true` + `defineProps<{ id: string }>()`).

### The Tasks tab: two views of the same data
```
ProjectTasksTab ── :tasks ──► <component :is>  =  TaskListView (table)  or  TaskKanbanView (three columns)
  loads the tasks   ◄── edit, delete ──┘
  form + delete modals
```
- The tab loads the tasks and owns the modals (`TaskForm`, "Delete task?"); a view only draws the tasks and emits
  what the user wants. After a change the tab loads again, and the new `tasks` reach the view on screen.
- The choice is in the URL (`?view=kanban`). The list has pages of 10; the board shows the first 50 tasks.
- The status changes only in the table: `TaskListView` calls `PATCH /api/tasks/{id}/status` and emits
  `statusChanged`. The board has no drag & drop.

### The task page: tabs in memory
- `TaskDetailsPage` (`/tasks/:id`) loads the task and shows `TaskInfo`, `TaskForm` (`?tab=edit`), `TaskComments` (`?tab=comments`) or `TaskAttachments` (`?tab=attachments`) inside `<KeepAlive>`:
  the hidden tab leaves the screen but stays in memory, with everything typed in it.
- `TaskComments` and `TaskAttachments` load their own list in `onActivated`: that hook runs every time the tab is shown, `onMounted` only once.
  The page number is a plain `ref`, because `KeepAlive` remembers it.
- `TaskForm` and `TaskComments` emit `unsavedChange`; the page's `onBeforeRouteLeave` guard returns a promise that the "Leave without
  saving?" modal answers. The guard is in the page, not in the form: Vue Router switches off the guards of a hidden
  `KeepAlive` component. A logged-out user is never stopped.

### The dashboard: Suspense
```
DashboardPage ── title, shown at once
  └─ <Suspense>  fallback: "Loading your numbers…"
       └─ DashboardStats   defineAsyncComponent (waits for the code) + "await execute()" in setup (waits for the data)
            └─ BarList     bars in plain CSS: each value's share of the total
```
- One call, `GET /api/dashboard/stats`, brings all the numbers. They can be 30 seconds old (server cache), so the page
  shows `generatedAtUtc`. Opening the page again loads them again.
- Suspense only knows "waiting" and "ready", not "failed": the error is handled inside `DashboardStats`.

### Errors: who catches what
- **Expected API errors** (400, 404, 409, server down): `useApi()` → `error` → a `BaseAlert` in the page.
- **Bugs** (an exception in a component's setup, template, watcher or event handler): `ErrorBoundary` in `App.vue`
  replaces the page with "Something went wrong" + "Try again"; the real error goes to the console.
- **No permission:** the router guard sends a user without the Admin role to `ForbiddenPage`. This is only for the eye;
  the real protection is the API's 403.
- **Unknown address:** the router's catch-all route → `NotFoundPage`.

### Live notifications
```
App.vue ── useNotifications()                     toast for task-created, task-status-changed, comment-added
             └─ useEventSource(openStream, ...)   connect while logged in · reconnect · close on log out / unmount
                  ├─ notificationsApi.openStream  GET /api/notifications/stream through http (axios, fetch adapter)
                  └─ readServerSentEvents         bytes → events (async generator)
```
- Reconnect after 1, 2, 4 … 30 seconds. No event for 60 seconds (heartbeat = 25 s) also counts as a lost connection.
- Every tab of the user gets the toast, also the tab that made the change. Messages sent while disconnected are lost.
- Each tab keeps one connection open. Over HTTP/1.1 (development) a browser allows 6 per site, for all tabs together;
  with HTTPS + HTTP/2 this limit is gone.

### Files: upload and download
- Upload: `BaseFileInput` gives a `File`; `attachmentsApi.upload` puts it in a `FormData` (field `file`) and reports
  0–1 through `onUploadProgress`. The browser writes the `Content-Type` itself. No 30-second timeout for files.
- Download: a link can't send the bearer header, so axios loads the file as a `Blob` and `saveFile()` hands it to the
  browser through a temporary `blob:` address with the original name. The whole file is in memory (at most 10 MB).

### Tags
- `TagPicker` (in `TaskForm`): one checkbox per tag, all with the same `v-model`, an array of tag ids. It loads the
  tags itself (`GET /api/tags`); the task is saved with ALL its `tagIds`, because PUT replaces everything.
- `TagChips` only shows tags (colored dot + name): task page, tasks table, Kanban cards and the Tags page.
- `TagsPage` (`/tags`) loads the list and owns the delete modal; `TagForm` adds a tag. The API has no "edit tag".

### Calling the API
```
page/component ──► useApi(projectsApi.get) ──► projectsApi.get(id) ──► http (axios instance) ──► /api/projects/{id}
   data / error / isLoading ◄── ApiError (any failure) ◄── response interceptor ◄──┘
```
- `api/http.ts`: the one axios instance, `baseURL: '/api'`. A request interceptor adds `Authorization: Bearer`
  from `setAccessTokenProvider()` (the auth store sets it); a response interceptor turns every failure into an
  `ApiError`.
- `api/apiError.ts`: `ApiError` with `status`, `code` (e.g. `Projects.NotFound`), `title`, `detail`, `errors`
  (field → messages), `correlationId`; `isValidation` and `fieldError(field)`. No network → `status 0`,
  `Network.Error`. Errors without a body code (e.g. the 401 from the JWT middleware) get `Http.<status>`.
- `api/<feature>.ts`: hand-written types matching the C# records (camelCase; Guid and dates as `string`) and one
  object of calls, e.g. `projectsApi.list(query)`. A 204 returns `Promise<void>`.
- `composables/useApi.ts`: reactive `data`, `error`, `isLoading` + `execute(...)` (never throws) and `reset()`.
  Only the latest call writes its result, so a slow, older answer never overwrites a newer one.

## API conventions
- All routes start with `/api`, grouped per feature (`/api/projects`, `/api/tasks`, ...).
  `MapEndpoints()` adds the `/api` prefix, so a slice maps `"projects"`, not `"/api/projects"`.
- Every slice has a `<Slice>Endpoint : IEndpoint` class; `AddEndpoints()` finds them all by scanning.
- JSON in camelCase. **Enums as strings** (`"status": "InProgress"`, `"priority": "High"`) via
  `JsonStringEnumConverter` (`ConfigureHttpJsonOptions` in `Program.cs`). Query strings use the exact names
  (`?status=InProgress`). A request that can't be read (unknown enum name, broken JSON) → 400 ProblemDetails.
- **Files:** upload = `multipart/form-data`, field `file`, one file, max 10 MB (`RequestSizeLimit` → 413 early),
  `.DisableAntiforgery()` (bearer tokens, no cookies). The file goes to `IFileStorage` under a Guid name
  (`StoredFileName`), never the user's name; the row goes to the database (file first, row second, file deleted
  again if the row fails). Download = `TypedResults.File(..., fileDownloadName)` → `Content-Disposition: attachment`,
  so an uploaded `.html`/`.svg` is downloaded, never shown on our site. Files live outside `wwwroot` (`App_Data/`,
  git-ignored). Deleting one attachment deletes its row, then its file. Deleting a task or project also deletes its attachment files: read the `StoredFileName`s in a
  transaction, `ExecuteDeleteAsync`, commit, then `IFileStorage.Delete` (the database cascade can't reach the disk).
- **Live notifications (SSE):** `GET /api/notifications/stream` stays open and sends `event:`/`data:` blocks
  (`TypedResults.ServerSentEvents` over an async iterator). Handlers call `NotificationHub.Publish(ownerId, ...)`
  **after** `SaveChangesAsync`; the hub writes to a bounded `Channel` (100, drop oldest) of each open connection of
  that user only. Events: `connected`, `heartbeat` (25 s), `task-created`, `task-status-changed`, `comment-added`;
  data = `Notification` (type, projectId, taskId, taskTitle, message, occurredAtUtc). Auth = normal bearer header
  (client uses `fetch`). The stream also ends on `ApplicationStopping`, so the server stops at once. Limits: in memory on one server (several servers would need e.g. Redis pub/sub), nothing is
  stored for users who aren't connected.
- **Caching:** `HybridCache` (`AddHybridCache()` in `Program.cs`, in-memory). Used only by `GetDashboardStats`:
  key `dashboard-stats:{userId}` (one entry per user), 30 seconds, no invalidation — the dashboard may be up to
  30 s behind; `generatedAtUtc` tells the client when the numbers were computed.
- Child resources: created and listed under their parent (`POST/GET /api/projects/{projectId}/tasks`), changed by
  their own id (`PUT/DELETE /api/tasks/{id}`). `PATCH` changes one field (`PATCH /api/tasks/{id}/status`).
- Dates/times are **UTC** and always end with `Z` (`"2026-12-07T22:19:56Z"`). SQLite forgets a `DateTime`'s
  Kind, so `AppDbContext.ConfigureConventions` applies `UtcDateTimeConverter` to every `DateTime`/`DateTime?`:
  values read back are marked UTC (no migration, the stored text is unchanged).
- Status codes: `200 OK`, `201 Created` (+ `Location`), `204 No Content`, `400`, `401`, `404`, `409`.
- Lists return `{ items, page, pageSize, totalCount }` (short lookup lists such as `GET /api/tags` return a plain array) — `PagedResponse<T>` + `ToPagedResponseAsync()` in
  `Common/Paging` (page starts at 1, default pageSize 10, maximum 50). Query-string filters are read with
  `[AsParameters] Query`; sort values are a fixed list, `-` in front = descending (`?sort=-createdAt`).
- **Ownership:** every query/command on user data filters by `OwnerId == currentUser.Id`. Another user's
  item answers **404**, not 403, so a stranger can't even learn that the id exists.
- Actions that are not "new field values" are `POST` sub-routes: `POST /api/projects/{id}/archive`, `/restore`.
- `DELETE /api/projects/{id}` deletes for good with `ExecuteDeleteAsync`; the database cascades to the tasks.

## Logging (Serilog)
- Code logs through the standard `ILogger<T>`; **Serilog** (`AddSerilog()` in `Program.cs`) decides where logs go.
- Configured in the `"Serilog"` section of `appsettings.json` (no code change needed to tune it):
  - **Console**: short format `[HH:mm:ss INF] message`.
  - **File**: `DailyTaskManager.Web/logs/log-YYYYMMDD.txt`, a new file every day, the last **14** kept;
    a `=====` separator before every request (see *Correlation id* below).
- Minimum level `Information`; `Microsoft.AspNetCore` and EF Core only from `Warning`. In Development,
  `appsettings.Development.json` shows the SQL that EF Core runs.
- `UseSerilogRequestLogging()` writes one line per HTTP request (method, path, status, duration).
- The `logs/` folder is generated at run time; don't commit it.

### Correlation id
- `CorrelationIdMiddleware` (`Common/Diagnostics`, first in the pipeline) gives every request one id:
  `HttpContext.TraceIdentifier`, generated by the server (an id sent by the client is not trusted).
- The id is put in a log scope, so **every** log event of that request carries the `CorrelationId` property.
- The log file is formatted with `Serilog.Expressions` (`ExpressionTemplate`): the middleware's first line
  (EventId `RequestStarted`) is drawn as a block between `=====` and `-----` lines with the method, path and
  correlation id; the request's other lines follow under it as `[HH:mm:ss.fff LVL] Source: message`.
- It is returned in the `X-Correlation-Id` response header and as `correlationId` in every ProblemDetails
  (`CustomizeProblemDetails` in `Program.cs`). A user reports the id → search the log file for it.

## Health checks
- `GET /health` returns `Healthy` (200) or `Unhealthy` (503) as plain text, for monitoring tools.
- It is mapped outside `/api`, because it is for infrastructure, not for the Vue app.
- A database check is added together with the database (phase 11).

## API documentation
- `AddOpenApi()` builds the OpenAPI document; in Development it is served at `/openapi/v1.json` and shown by
  Scalar at `/scalar` (Visual Studio opens it on F5 through `launchUrl`).
- Endpoints return `IResult`, so each slice describes its responses with `.WithSummary()`, `.Produces<T>()` and
  `.ProducesValidationProblem()`.
- Schema names include the slice name (`GetServerTimeResponse`), because every slice has its own `Response`.
