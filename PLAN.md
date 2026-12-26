# Daily Task Manager — Build Plan (48 phases + 8 added: 16a–16c, 40b, 41b, 44b, 45b, 48a)

We build **one phase at a time**. Each phase: explain the concept → write a little code → run and verify → summarize.
Tick a box when the phase is done. The number 43 is not used.

See also: [README.md](README.md) · [REQUIREMENTS.md](REQUIREMENTS.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [AGENTS.md](AGENTS.md)

---

## Part A — Backend foundations
- [x] **1.** Solution (`DailyTaskManager.slnx`) + empty Minimal API project, run Hello World. *Concept: Minimal API.*
- [x] **2.** Vertical Slice Architecture explained; folders `Common`, `Features`, `Domain`, `Infrastructure`. *Concept: VSA.*
- [x] **3.** `Result<T>` + `Error` + `ToHttpResult()` → ProblemDetails. *Concept: Result pattern vs exceptions.* (temporary demo endpoints `/api/demo/results/*` in `Program.cs`, removed in phase 6)
- [x] **4.** CQRS interfaces: `ICommand`, `IQuery`, `ICommandHandler`, `IQueryHandler`. *Concept: separating reads and writes.*
- [x] **5.** `AddCqrs()` assembly scanning; endpoints get their handler **injected directly** (a custom `IDispatcher` was built, then removed by decision — same style as the Carter template). *Concept: dependency injection.* (temporary demo `/api/demo/handlers/*` + demo handlers in `Program.cs`, removed in phase 6)
- [x] **6.** Own `IEndpoint` (no Carter) + `AddEndpoints()`/`MapEndpoints()` under `/api`; first slice `Features/Server/GetServerTime.cs`; demo code removed; README.md added. *Concept: a slice end to end.*
- [x] **7.** FluentValidation + `ValidationDecorator`, wired with our **own small `Decorate()` helper** (no Scrutor); `GetServerTime` got an optional validated `timeZone`. *Concept: decorators / pipeline.*
- [x] **8.** `LoggingDecorator` (outermost) + `GlobalExceptionHandler` (`Common/Errors`) → safe 500 ProblemDetails.
- [x] **9.** OpenAPI (`/openapi/v1.json`) + Scalar UI (`/scalar`, Development only, opens on F5); schemas named per slice (`GetServerTimeResponse`). Optional health checks **applied**: `/health`.

## Part B — Data
- [x] **10.** Domain entities (rich style, same as the Carter template) + enums `TaskItemStatus`, `TaskPriority`: `ApplicationUser` (was `User`), `Project`, `TaskItem`, `Tag`, `Comment`, `Attachment`. *Concept: entities + relations.*
- [x] **11.** `AppDbContext` + SQLite + entity configurations; add a database health check to `/health` (Unhealthy until the database is created in phase 12).
- [x] **12.** First EF Core migration `InitialCreate` (`dotnet-ef` local tool) + `MigrateDatabaseAsync()` at startup in Development; `/health` is Healthy.
  - *Added after phase 12, on request:* **Serilog** (Console + daily files in `logs/`, 14 kept, request logging), same as the Carter template.
  - *Added after phase 12, on request:* **Correlation id** (`CorrelationIdMiddleware`): one id per request in every log line, the `X-Correlation-Id` header and ProblemDetails `correlationId`. Log file draws a `=====` separator before every request (`Serilog.Expressions`).
- [x] **13.** Seed demo data: `DemoDataSeeder` via `UseAsyncSeeding` (Development, empty database only) — demo user, 3 projects (1 archived), 3 tags, 6 tasks with due dates relative to today, 3 comments.

## Part C — Authentication
- [x] **14.** `Register` slice (`POST /api/auth/register` → 201, 409 `Auth.EmailTaken`, 400 validation) with **ASP.NET Core Identity** (user's choice): `ApplicationUser : IdentityUser<Guid>` with `FullName`, `AppDbContext : IdentityUserContext<ApplicationUser, Guid>`, default `AspNet*` table names (no roles), `UserManager` for hashing/password rules/unique email/lockout. `InitialCreate` migration recreated.
- [x] **15.** `JwtOptions` (validated at startup; dev key in `appsettings.Development.json`) + `TokenService` (`JsonWebTokenHandler`, claims sub/email/name/jti, 60 min) + `Login` slice (same 401 for unknown email and wrong password; Identity lockout 5 → 5 min). Optional rate limiting **applied**: `auth` policy, 10 requests/minute per IP on login + register → 429.
- [x] **16.** JWT bearer authentication (`AddJwtAuthentication`), `/api` group protected by default (`RequireAuthorization`, public endpoints use `.AllowAnonymous()`), `UseStatusCodePages` for ProblemDetails on 401/404, `ICurrentUser`, `GetCurrentUser` slice (`GET /api/auth/me`), Bearer scheme in OpenAPI/Scalar (lock on protected operations).

### Admin role (added after phase 16, on request)
Numbered 16a–16c so the later phase numbers stay the same.
- [x] **16a.** Roles in Identity: `AppDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>` (adds `AspNetRoles`, `AspNetUserRoles`, `AspNetRoleClaims`), `.AddRoles<IdentityRole<Guid>>()`, new migration `AddRoles`; seed the `Admin` role + an admin user (`admin@dailytasks.local`); `TokenService` puts the user's roles in the token (`role` claim). *Concept: roles as claims.* Done: `Roles.Admin` constant, seeder split into independent parts (admin added to the existing database), roles also returned by login (`user.roles`) and `/api/auth/me`.
- [x] **16b.** Admin policy (`RequireRole("Admin")`) on an `/api/admin` route group + `GetUsers` slice (`GET /api/admin/users`: name, email, created, locked?). Normal user → **403 Forbidden**, no token → 401. *Concept: authentication (401) vs authorization (403).* Done as a named policy `Policies.AdminOnly` that each admin endpoint requests with `.RequireAuthorization(Policies.AdminOnly)` (routes start with `admin/`); bearer `RoleClaimType = "role"`.
- [x] **16c.** `UnlockUser` slice (`POST /api/admin/users/{id}/unlock`): clears the Identity lockout of a user. Done: `SetLockoutEndDateAsync(null)` + `ResetAccessFailedCountAsync`, 204 (idempotent), 404 `Admin.UserNotFound`, `{id:guid}` route constraint.

## Part D — Feature slices
*Phases 17–20 were built together, on request.* All project slices filter by the owner (`ICurrentUser`);
another user's project → 404 `Projects.NotFound`. Shared inside the feature: `ProjectRules` (validation) and `ProjectErrors`.
- [x] **17.** `CreateProject` (`POST /api/projects` → 201 + `Location`; color optional, `#rrggbb`, default `#3b82f6`).
- [x] **18.** `GetProjects` (search, sort, paging): `GET /api/projects?search=&sort=&includeArchived=&page=&pageSize=`,
  `[AsParameters]`, `PagedResponse<T>` in `Common/Paging`, `taskCount` per project; archived hidden by default.
- [x] **19.** `GetProjectById` (task + done counts), `UpdateProject` (`PUT`, body `Request` + route id → `Command`, 204).
- [x] **20.** `DeleteProject` (`ExecuteDeleteAsync`, cascade to tasks, 204), `ArchiveProject` + `RestoreProject`
  (`POST .../archive`, `.../restore`, 204, idempotent).
  - *Added after phase 20, on request:* `UtcDateTimeConverter` for every `DateTime` (`ConfigureConventions`), so
    dates read from SQLite come out as UTC and the JSON ends with `Z`.
  - *Changed after phase 20, on request:* every slice split into **a folder with one file per part**, like the
    Carter template (`CreateProject/CreateProjectCommand.cs`, `...Validator.cs`, `...Handler.cs`, `...Response.cs`,
    `...Endpoint.cs`); errors moved to `AuthErrors`/`AdminErrors`/`ProjectErrors`. Behavior unchanged.
*Phases 21–23 were built together, on request.* A task belongs to whoever owns its project (an `EXISTS` on
`Projects.OwnerId`); someone else's task → 404 `Tasks.NotFound`, someone else's project → 404 `Projects.NotFound`.
Shared inside the feature: `TaskRules`, `TaskErrors`. Decided by the user: **enums as strings in JSON**
(`JsonStringEnumConverter` in `Program.cs`: `"status": "InProgress"`).
- [x] **21.** `CreateTask` (`POST /api/projects/{projectId}/tasks` → 201; priority defaults to Medium, status Todo,
  `tagIds` must be the caller's own tags → else 400 on `tagIds`), `UpdateTask` (`PUT /api/tasks/{id}` → 204, replaces
  all fields incl. tags; priority required).
- [x] **22.** `GetTasksByProject` (`GET /api/projects/{projectId}/tasks`): filters status, priority, tagId,
  dueFrom/dueTo, overdue, search; sort dueDate (default, no due date last), priority, createdAt, title (± desc);
  paging; each task with `isOverdue`, tags, comment and attachment counts.
- [x] **23.** `ChangeTaskStatus` (`PATCH /api/tasks/{id}/status`, Done sets `completedAtUtc`, leaving Done clears it),
  `DeleteTask` (`ExecuteDeleteAsync`, cascades to comments/attachments/tag links).
  - *Fixed during phase 23:* `GlobalExceptionHandler` answers **400** (not 500) to `BadHttpRequestException`
    (unknown enum name in the query string, broken JSON body).
- [x] **24.** Tags: `CreateTag` (`POST /api/tags` → 201; name unique per user ignoring case → 409 `Tags.NameTaken`;
  color optional, default `#64748b`), `DeleteTag` (`DELETE /api/tags/{id}` → 204; the tag disappears from its tasks,
  the tasks stay), `GetTags` (`GET /api/tags`: all the caller's tags by name with `taskCount`, **no paging** — a short
  lookup list for the tag picker). Errors in `TagErrors`.
- [x] **25.** Comments: `AddComment` (`POST /api/tasks/{taskId}/comments` → 201; author = caller), `GetComments`
  (`GET /api/tasks/{taskId}/comments`: paged, oldest first, author name via a JOIN with `AspNetUsers`, `canDelete`),
  `DeleteComment` (`DELETE /api/comments/{id}` → 204; only the author, on a task of their project). Ownership goes two
  levels up: comment → task → project → owner. Errors in `CommentErrors`.
- [x] **26.** Attachments: `UploadAttachment` (`POST /api/tasks/{taskId}/attachments`, multipart field `file`,
  max 10 MB → 413, empty → 400, 201), `GetAttachments` (`GET /api/tasks/{taskId}/attachments`: paged, newest first,
  `downloadUrl`), `DownloadAttachment` (`GET /api/attachments/{id}/download`: the file with
  `Content-Disposition: attachment`; missing file → 404 `Attachments.FileMissing`). Files on disk through
  `Infrastructure/Storage` (`IFileStorage`, `LocalFileStorage`, `FileStorage:RootPath` = `App_Data/attachments`,
  git-ignored).
  - *Fixed after phase 26, on request:* `DeleteTask` and `DeleteProject` also delete the attachment **files** on disk
    (names read in a transaction before the `ExecuteDeleteAsync`, files deleted after the commit; a file that can't
    be deleted is logged as a warning, not an error).
- [x] **27.** `GetDashboardStats` (`GET /api/dashboard/stats`): projects active/archived; tasks of active projects
  by status, overdue, due today, due in the next 7 days, completed in the last 7 days; open tasks by priority;
  progress per active project. Aggregates in SQL (`GroupBy(_ => 1)` + conditional `Count`). Optional **HybridCache
  applied** (user's choice: short expiration only): package `Microsoft.Extensions.Caching.Hybrid`, `AddHybridCache()`,
  key `dashboard-stats:{userId}`, 30 seconds, no invalidation (`generatedAtUtc` shows the age).
- [x] **28.** `NotificationHub` + `StreamNotifications` (Server-Sent Events): `GET /api/notifications/stream`
  (`TypedResults.ServerSentEvents`, async iterator). `Infrastructure/Notifications/NotificationHub` (singleton, one
  bounded `Channel` per open connection, per user). Events: `connected`, `heartbeat` (every 25 s when quiet),
  `task-created` (CreateTask), `task-status-changed` (ChangeTaskStatus, only on a real change), `comment-added`
  (AddComment) — only to the owner's own connections, after the save. **Auth decided by the user: the normal
  `Authorization: Bearer` header** — the Vue client (phase 47) reads the stream with `fetch`, not `EventSource`.

## Part E — Backend tests
- [x] **29.** `DailyTaskManager.Web.Tests` with xUnit + `WebApplicationFactory`; tests for auth and projects.
  User's choices: **xUnit v3** (on Microsoft.Testing.Platform, turned on in `global.json`), **a temporary SQLite
  file** per test class (deleted after), **xUnit's built-in `Assert`** (no assertion library).
  `DailyTaskManagerFactory` only replaces configuration (connection string, file storage, log path, login rate
  limit). The auth rate limit is now read from `RateLimiting:AuthPermitLimit` (default 10) so the tests can raise it.
  24 tests: register/login/me (201, 409, 400, 401) and projects (CRUD, archive/restore, search/sort/paging,
  validation, another user's project = 404).

## Part F — Frontend foundations
- [x] **30.** Create the Vue app in `DailyTaskManager.Web/ClientApp`; tour the generated files. *Concept: SFC, Vite.*
  Created with `create-vue@3.24.0 --ts --router --pinia --eslint --prettier` (oxlint comes with ESLint);
  package name `daily-task-manager-client`. Installed: Vue 3.5.47, Vue Router 5.6.1, Pinia 4.1.0, Vite 8.4.2,
  TypeScript 6.0.3. The example pages (HelloWorld, TheWelcome, counter store, About) stay until our own pages
  replace them. Known until phase 31: the web project still treats `ClientApp/*.json` as Content (copied to `bin`).
- [x] **31.** Wire Vue into the API: SpaProxy, `.csproj` settings, Vite `/api` proxy, publish → `wwwroot`, `MapFallbackToFile`; light/dark theme with CSS variables.
  `Microsoft.AspNetCore.SpaProxy` 11.0.1. The "Hello World!" `/` endpoint was removed (the Vue app owns `/`) and
  `launchUrl: scalar` too (the browser now opens the Vue app). Verified: `dotnet run` starts Vite, `/api` through
  Vite works, `dotnet publish` + Production serves `/`, `/about`, `/projects/42` as Vue and `/api/nope` as 404.
- [x] **32.** `useApi` composable + typed API client.
  User's choices: **axios** (1.22.0) and **hand-written types**. Modules so far: `server`, `auth`, `projects`;
  the others (tasks, tags, comments, attachments, dashboard) are added in the phase that first uses them.
  `components/ApiCheck.vue` on the home page is a TEMPORARY demo (a call that works + a 401), removed later.
  Later, `useApi` got a `shallowRef` for its data (optional concept, chosen): only replacing the whole value updates the screen.
- [x] **33.** Pinia `auth` store.
  **Plan change chosen by the user:** "access token in memory + refresh token in an HttpOnly cookie" (instead of
  keeping the JWT in localStorage). Backend: `RefreshToken` entity + migration `AddRefreshTokens`,
  `AuthSessionService`, `RefreshTokenCookie`, Login now also sets the cookie, new slices `RefreshSession`
  (`POST /api/auth/refresh`, rotation + reuse detection) and `Logout` (`POST /api/auth/logout`); access token
  60 → 15 minutes; 6 new tests (`SessionTests`, 30 in total). Frontend: setup store `stores/auth.ts`,
  `restoreSession()` in `main.ts`, 401 → refresh → retry in `api/http.ts`. Optional concept **storeToRefs**
  applied in `ApiCheck.vue`.
- [x] **34.** Vue Router: routes, lazy loading, auth guards.
  Every page is lazy (`() => import(...)`) under `src/features/<feature>/<Name>Page.vue`, as a `PagePlaceholder`
  until its own phase. Routes: `/` dashboard, `/login`, `/register`, `/projects`, `/projects/:id`, `/tasks/:id`,
  `/tags`, `/admin/users`, catch-all 404. Protected by default (`meta.public` opts out), `guestOnly`,
  `requiresAdmin`; `?redirect=` back after login, checked by `safeRedirect()` (no open redirect). `App.vue` has the
  header/nav and sends the user to login when the session ends on a page. The create-vue demo files were deleted.
- [x] **35.** Login + Register pages (`defineModel`, `v-focus`).
  `components/BaseInput.vue` (label + input + error, `defineModel`), `directives/focus.ts` (`vFocus`, focuses the
  input inside a component too), `features/auth/AuthCard.vue` (frame with default + `footer` slots). Errors come
  from `ApiError`: `fieldError()` under each field, `Auth.EmailTaken` under the email, anything else at the top.
  Register logs the user in right after, and both pages keep `?redirect=`. The `ApiCheck` demo was deleted.
- ~~**36.** vue-i18n Arabic/English + RTL switching.~~ **Removed** (2026-12-17, the user's decision: too much to
  follow while learning). The app is English only; no vue-i18n. The number 36 is kept so the other phase numbers
  stay the same. CSS logical properties stay (good practice, and RTL can still be added later).

## Part G — Frontend features
- [x] **37.** Base components with props, emits and slots (`BaseCard`, `BaseInput`).
  `BaseCard` (prop `title`; slots `header` with an `<h2>` fallback, default, `footer`), now the frame of
  `AuthCard` (fills `#header` with an `<h1>`, passes its slots on). `BaseInput`: `useId()` (chosen) for
  `label for`/`id` and `aria-describedby` (hint + error), new `hint` prop. `BaseAlert` (chosen for emits): default
  slot for the message, `dismissible` prop, `defineEmits<{ close: [] }>()`; used for the login/register error.
  Skipped by the user: reactive props destructure, `inheritAttrs`/`useAttrs`, `v-once`.
- [x] **38.** `BaseModal` with `Teleport`.
  `BaseModal` (`v-model` open/closed, `title` prop, default + `footer` slots, title linked with `useId()` +
  `aria-labelledby`); closes on Esc, a click on the background (`@click.self`) or ✕. Chosen by the user:
  `<Teleport defer to="#modals">` (the `#modals` container is the last element of `App.vue`) and `nextTick` (focus
  the dialog after it is drawn; the focus goes back to the opening button on close). Used for the "Log out?"
  confirmation in `App.vue`. New theme variable `--color-overlay`.
- [x] **39.** Toast plugin (`app.use`) + `TransitionGroup`.
  `src/plugins/toast.ts`: `createToast()` plugin (`app.use` in `main.ts`) whose `install` does `app.provide()` of one
  toast service; components call `useToast()` (`inject`, chosen by the user over `globalProperties`).
  `toast.success/error/info(message)`, auto-close after 4 s, `dismiss(id)`; `items` is `readonly()`.
  `ToastContainer.vue` (once, in `App.vue`) draws them in a `<TransitionGroup name="toast">` (enter/leave/move
  classes, `:key` = toast id, `aria-live="polite"`). Used after log in, register and log out (the user's choice).
  Skipped by the user: CSS Modules.
- [x] **40a.** Projects list, part 1: `DataTable` with scoped slots. *(Phase 40 split in two by the user.)*
  `DataTable.vue` is generic (`<script setup generic="T extends { id }">`, chosen by the user) with `defineSlots`:
  one scoped slot per cell (`cell-<key>`, gets `{ row }`; fallback = the value as text) and an `empty` slot.
  Column type `DataTableColumn<T>` in `components/dataTableColumn.ts` (`key: keyof T`). `ProjectsPage` loads the
  first page with `useApi(projectsApi.list, { immediate: true })` and fills the name (color dot + link + Archived
  badge), description and date cells. Checked: a wrong key or `row.nmae` is a type-check error.
- [x] **40b.** Projects list, part 2: search with `useDebounce` (with `onWatcherCleanup`, chosen), sort, show
  archived, `usePagination`, filters synced to the URL. (`customRef` skipped by the user.)
  The URL is the only store of the filters (`features/projects/projectFilters.ts`: `parseProjectFilters` checks
  every value, bad ones become defaults; `toProjectQuery` leaves defaults out). Sort and "Show archived" use writable
  computeds (`get` reads the URL, `set` pushes a new one); search box → `useDebounce` (300 ms, timer cancelled
  with `onWatcherCleanup`) → URL. `watch(filters, …, { immediate: true })` loads the page; `?page=` past the end
  moves to the last page. `usePagination` only calculates (pageCount, hasPrevious/Next, firstItem/lastItem).
  Checked: typing "web" = one request, Back/Forward restore the list and the box, leaving within 300 ms sends nothing.
  Afterwards the page was split at the user's request: URL + search logic → `useProjectFilters.ts`, pager → `BasePager.vue`.
- [x] **41.** Project details with nested routes.
  `/projects/:id` has three child routes (tabs; the user chose all three): Overview (path `''`, name
  `project-details`), Tasks (`project-tasks`, a `DataTable` + `BasePager`, page in the URL) and Settings
  (`project-settings`: edit, archive/restore, delete with a `BaseModal`). The parent `ProjectDetailsPage` loads the
  project once, watches the `id` prop and passes the project to its `<RouterView>`; Settings emits `changed` and the
  parent reloads. Header/tab color with `v-bind()` in CSS (chosen). New `api/tasks.ts` and `utils/dates.ts`.
- [x] **41b.** (added, user said yes) Create projects; create, edit and delete tasks.
  One form for create AND edit: `ProjectForm.vue` (New project modal + Settings tab) and `features/tasks/TaskForm.vue`
  (New/Edit task modal). The form saves by itself and emits `saved`. New `BaseField.vue` (label + error around a
  textarea/select/color input, `:slotted()` CSS) and an `actions` slot in `DataTable`. Editing a task sends its
  current `tagIds` back, because PUT replaces everything (choosing tags in the form comes in phase 44b).
  Afterwards, at the user's request, all inputs got ONE shape and their own folder `components/inputs/`: `BaseInput`
  (moved), `BaseTextarea`, generic `BaseSelect`; `BaseField` became their inner frame (a scoped slot gives `control`:
  id + aria attributes, put on the element with `v-bind="control"`).
  Each row of the tasks table has a status list (chosen): a new choice is saved at once with
  `PATCH /api/tasks/{id}/status`; on an error the old status comes back, with an error toast.
- [x] **42.** List ↔ Kanban view with a dynamic component.
  `ProjectTasksTab` loads the tasks and draws `<component :is>`: `TaskListView` (the table) or `TaskKanbanView` (three
  columns). The board has no drag & drop; its cards have Edit and Delete (chosen), and the status changes only in the
  table. Both get the same `tasks` prop and send `edit`/`delete`; the modals are in the tab, once.
  The choice is in the URL (`?view=kanban`). The board shows at most 50 tasks (the API's limit for one answer) and
  says so when there are more.
- [x] **44a.** Task details tabs with `KeepAlive`. *(Phase 44 split in two by the user.)*
  Backend (chosen): new slice `GetTaskById` (`GET /api/tasks/{id}`, with the project's id and name; someone else's
  task → 404); `CreateTask` now sends a `Location` header. `TaskDetailsPage` loads the task and has two tabs (chosen):
  Details (`TaskInfo`) and Edit (`TaskForm`), the choice in the URL (`?tab=edit`). `<KeepAlive>` keeps the hidden tab in
  memory, so a half-written edit survives. `onBeforeRouteLeave` (chosen) asks in a `BaseModal` before the page is left
  with unsaved text; the form reports it with `unsavedChange`. Closing or reloading the browser tab does not ask.
- [x] **44b.** Tags: add them and show them. *Concept: one `v-model` with many values (checkboxes and an array).*
  No backend change. `TagPicker` in `TaskForm` chooses a task's tags; `TagChips` shows them on the task page, in the
  table and on the Kanban cards (all three chosen). The Tags page (chosen) lists the tags with their task count, adds
  one (`TagForm`: name + color; a taken name → the server's 409 message) and deletes one after a `BaseModal` question.
  Changed tags count as unsaved (`unsavedChange`); the same tags in another order do not.
- [x] **45a.** Comments. *(Phase 45 split in two by the user.)* *Concept: `onActivated`.*
  A third tab on the task page (chosen), `?tab=comments`, inside the same `<KeepAlive>`: `TaskComments` lists the
  comments (oldest first, 10 per page), adds one and deletes one after a `BaseModal` question (button only when the
  server says `canDelete`). `onActivated` loads them again every time the tab is shown. A half-written comment also
  counts as unsaved when the page is left. New `api/comments.ts` and `formatDateTime`. No backend change.
- [x] **45b.** Attachments. *Concepts: `FormData`, upload progress, a file input without `v-model`, `Blob` download.*
  A fourth tab, `?tab=attachments`: `TaskAttachments` lists the files (newest first, 10 per page), uploads one with a
  progress bar (chosen; axios `onUploadProgress`), downloads and deletes. New `BaseFileInput` (its `v-model` is a
  `File` or null), `api/attachments.ts` and `utils/files.ts`. The 10 MB limit is checked before sending too.
  Backend (chosen): new slice `DeleteAttachment` (`DELETE /api/attachments/{id}` → 204; the row first, then the file on
  disk; someone else's → 404).
- [x] **46.** Dashboard with `Suspense` + async components.
  `DashboardPage` shows its title at once; `<Suspense>` shows "Loading your numbers…" while it waits for the code of
  `DashboardStats` (`defineAsyncComponent`) and for the `await execute()` in its setup. All four sections were chosen:
  number cards, tasks by status, open tasks by priority (both with `BarList`, plain CSS bars, no chart library) and the
  progress of each active project. An error shows in a `BaseAlert`: `useApi` never throws, so Suspense never fails.
  New `api/dashboard.ts`. No backend change.
- [x] **47.** Live notifications with `useEventSource` + lifecycle hooks. Each one is a toast (chosen: toast only, no
  bell or list; open pages do not reload by themselves; `effectScope` skipped).
  `api/notifications.ts` opens the stream through `http` (axios `adapter: 'fetch'`, `responseType: 'stream'`: bearer
  header and 401 → refresh for free), `utils/serverSentEvents.ts` reads the events (async generator),
  `composables/useEventSource.ts` connects while logged in, reconnects (1 s … 30 s, or after 60 s of silence) and closes
  in `onUnmounted`; `features/notifications/useNotifications.ts` is used once, in `App.vue`.
  Two problems of an always-open connection solved: the stream now ends when the server stops (Ctrl+C took 30 s), and
  the tabs refresh the session one at a time (`navigator.locks` in the auth store).
- [x] **48.** `ErrorBoundary` (`onErrorCaptured`), `provide/inject` theme, `useTemplateRef`/`defineExpose`, 404 page.
  `ErrorBoundary` around the `<RouterView>` of `App.vue`: a bug in a page shows a message + "Try again", the menu keeps
  working, opening another page clears it. `useTheme.ts` (`provideTheme()` in `App.vue`, `useTheme()` below it) +
  `ThemeToggle.vue`: ONE button light ↔ dark (chosen), saved in localStorage; follows the system until the first click.
  `BaseInput` exposes `focus()`; `TagForm` uses it to put the cursor back after adding a tag. The 404 page already
  existed (phase 34).
- [x] **48a.** Admin page (users list + unlock button), admin link shown only to admins, "forbidden" page for 403.
  `api/admin.ts`, `AdminUsersPage` (`DataTable`; "Unlock" only on locked accounts, no confirmation: it destroys
  nothing), `ForbiddenPage` (`/forbidden`): the guard sends a user without the role there (before: silently to the
  dashboard). The route keeps `meta.requiresAdmin` from phase 34. No backend change.

## Part H — Finish
- [x] **49.** Lint, type-check and build cleanup. Prettier on 8 old files, mixed line endings fixed in 12 C# files (no
  code changed), `PagePlaceholder.vue` and the unused `--section-gap` removed, `<html lang="en">`. Checked: 0 build
  warnings, lint, 30 tests, no vulnerable packages, no Vue warnings on any page in development (only the "Suspense is
  experimental" notice).
- [x] **50.** Finalize README.md (created early, in phase 6): run and publish instructions, screenshots (`docs/screenshots/`)
  and a feature map; short `ClientApp/README.md` instead of the Vue template's text. The run, test and publish commands were
  tried on a clean copy of the project.

---

## Optional extra concepts (decided one at a time)
These are **not** built by default. When we reach the phase in parentheses, the concept is explained first and
you decide: apply it or skip it.

| Group | Concept (phase) |
|---|---|
| Vue 3.5 | reactive props destructure (37) ✗ skipped, ~~`useId()` (37)~~ ✅ applied, ~~`onWatcherCleanup()` (40b)~~ ✅ applied, ~~`<Teleport defer>` (38)~~ ✅ applied |
| Advanced components | ~~generic `DataTable<T>` + `defineSlots` (40a)~~ ✅ applied, `defineOptions` + `useAttrs` (37) ✗ skipped, `v-once` (37) ✗ skipped |
| Reactivity | `toRefs` (33), `customRef` (40) ✗ skipped, ~~`shallowRef` (32)~~ ✅ applied, `effectScope` (47) ✗ skipped, ~~`nextTick` (38)~~ ✅ applied |
| CSS | scoped CSS (37) ✅ already used in every component since phase 34, CSS Modules (39) ✗ skipped, ~~`v-bind()` in CSS (41)~~ ✅ applied |
| Router | ~~`onBeforeRouteLeave` (44a)~~ ✅ applied |
| .NET | ~~health checks (9)~~ ✅ applied, ~~rate limiting on login (15)~~ ✅ applied, ~~HybridCache (27)~~ ✅ applied (30 s, no invalidation) |
