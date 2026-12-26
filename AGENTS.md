# AGENTS.md — Instructions for AI coding agents

This file tells any AI assistant (Claude, Copilot, Codex, Cursor, ...) how to work on this project.
Read it before changing anything. Also read [REQUIREMENTS.md](REQUIREMENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md)
and [PLAN.md](PLAN.md).

## About the user
- The user is **learning** .NET (VSA, CQRS, Minimal API) and Vue while building this project.
- The user speaks **Arabic**. Explain concepts in Arabic unless they write in another language.

## How to work
1. **One phase at a time.** Follow [PLAN.md](PLAN.md) in order. Finish one phase, then **stop** and wait for the
   user to say "continue". Never do several phases in one go.
2. **Each phase:** explain *what* and *why* → write a small amount of code → build and run to verify →
   summarize what was learned and which files to open.
3. **Tick the phase** in PLAN.md when it is done, and keep README.md (feature map too) and ARCHITECTURE.md correct.
4. **Never add anything the user did not choose.** If the user skips a question or is unsure, recommend an option
   and let them decide. Optional concepts in PLAN.md are applied only after the user says yes.
5. **Ask before** changing the plan, adding packages that aren't listed, or restructuring folders.
6. If the solution is open in Visual Studio, warn the user before moving or renaming files.

## Project rules
- **Structure:** flat solution. No `src/`, `tests/`, `backend/` or `frontend/` folders.
- **Frontend inside the web project:** Vue lives in `DailyTaskManager.Web/ClientApp`. Never create a separate
  frontend project outside it (workplace rule). The Vue app calls relative `/api/...` URLs only (Vite's proxy in
  development, the same server after publish): no hard-coded API host, no CORS. Never map an endpoint at `/`
  (it belongs to the Vue app); every other unknown address falls back to `index.html`.
- **API calls (Vue):** only through the axios instance in `src/api/http.ts`, via a typed module
  `src/api/<feature>.ts` (hand-written interfaces matching the C# records). Components never call axios or
  `fetch` directly (the SSE stream too: `http` with axios' fetch adapter) and check `ApiError.code`, never error texts.
  Use `useApi()` for loading/error state. Its `data` is a `shallowRef`: replace the whole value, never change it from
  the inside (`data.value.items.push(...)` would not update the screen).
- **Sessions:** the access token lives only in the Pinia `auth` store (memory); never put a token in
  localStorage, sessionStorage or a URL. The refresh token is only the HttpOnly cookie, written by endpoints through
  `RefreshTokenCookie`; never return it in a JSON body. Components read store state with `storeToRefs()`.
- **Routes & pages:** a page is `src/features/<feature>/<Name>Page.vue`, registered lazily with a `name` in
  `src/router/index.ts`. Pages need a login unless `meta: { public: true }`; navigate by route name, never by
  hard-coded paths; use `safeRedirect()` for any redirect taken from the URL.
- **Tabs / nested routes:** tabs with an address are child routes (`children`), files named `<Name>Tab.vue`. The
  parent page loads the shared data and passes it through `<RouterView :project="..." />`; a tab never loads it again
  and never changes it: it emits `changed` and the parent reloads. Watch the `id` prop (the page is reused for another id).
- **Views of the same data** (list/board): swapped with `<component :is>`, the choice is in the URL. The parent loads the
  data and gives every view the same props; the views send `edit`/`delete` and the modals stay in the parent, once. The board
  (`TaskKanbanView`) has no drag & drop and does not change the status.
- **Tabs that keep their state** (the task page): `<KeepAlive>` around ONE `v-if`/`v-else-if`/`v-else` chain, the choice in the URL
  (`?tab=`). A tab that loads its own data does it in `onActivated` and keeps its page number in a `ref` (the exception to
  "list filters live in the URL"). After a change inside a tab do NOT reload the task: `TaskForm` refills itself when the task
  changes, so a half-written edit would be lost. Unsaved text: the tab emits `unsavedChange` and the PAGE asks in `onBeforeRouteLeave` with a `BaseModal`.
- **Suspense** is used only on the dashboard (it is still marked experimental in Vue). Everywhere else show loading with
  `useApi`'s `isLoading`. Inside a Suspense await only `execute()` (it never throws) and show `error` in the component.
- **Charts:** simple bars with `BarList` (value always written next to the bar). No chart library without asking.
- **Dates in the UI:** `formatDate` / `formatDateTime` (UTC moments) and `formatDay` (`DateOnly` days) from `src/utils/dates.ts`.
- **Forms:** fields use `BaseInput`, `BaseTextarea` or `BaseSelect` (all in `src/components/inputs/`) with `v-model` (help text through its `hint` prop); show server errors with
  `ApiError.fieldError('<field>')` under the field and other errors above the form in a `BaseAlert`; disable the
  submit button while sending. Never hard-code an element `id`: use `useId()`. `BaseField` is the
  frame INSIDE those components (label, hint, error, look of the control): pages never use it; a new kind of input is
  a new `Base*.vue` in that folder, built on `BaseField` and `FieldProps`. Create and edit share ONE `<Name>Form.vue`: an optional prop (the item) means
  edit; the form calls the API itself and emits `saved`, the parent closes the modal, shows the toast and reloads.
  A PUT replaces every field, so send back also the ones a form does not show.
- **Files (Vue):** choose one with `BaseFileInput`; send it as `FormData` without setting `Content-Type`; download through
  the API module as a `Blob` + `saveFile()` (`src/utils/files.ts`), never with a plain link and never with a token in the URL.
- **Tags:** show them only with `TagChips`, choose them only with `TagPicker` (`v-model` = array of ids), both in
  `src/features/tags/`. `TagPicker` is a `<fieldset>` of checkboxes, so it is not built on `BaseField` (one label, one input).
- **Base components** (`src/components/Base*.vue`): a box/frame is a `BaseCard`, an error message a `BaseAlert`,
  a dialog or confirmation a `BaseModal` (`v-model` + `title`). Modals always go through `BaseModal`, which
  teleports to the single `#modals` container at the end of `App.vue` (`<Teleport defer>`); keep that container
  last and never add another fixed id.
  A component never hides or changes its parent's state itself: it emits an event (`defineEmits`) and the parent
  decides. `BaseInput` does not forward unknown attributes to its `<input>` (the user skipped `inheritAttrs`): add a prop.
- **Tables:** a list of items is a `DataTable` with typed columns (`DataTableColumn<Item>[]`); change how a cell looks
  with its scoped slot `#cell-<key>="{ row }"`, never by copying the table. Row buttons (Edit, Delete) go in its `#actions="{ row }"` slot. Rows need an `id` (it is the `:key`).
- **List filters** (search, sort, page...) live in the URL query, never in a second copy of state: parse and check
  them in a `<feature>Filters.ts` file (bad values → defaults, defaults left out of the URL), change them with
  `router.push({ query })`, and load the list in `watch(filters, …, { immediate: true })`. A search box goes
  through `useDebounce` before it reaches the URL. Keep this logic in a `use<Feature>Filters.ts` composable next to
  the page (see `useProjectFilters.ts`), not in the page. The pager is a `BasePager` (it only emits `change`).
- **Toasts:** a short "it worked" message (saved, deleted, logged in) is `useToast().success(...)`
  (`src/plugins/toast.ts`); never a second toast list or container (`ToastContainer` is used once, in `App.vue`).
  Errors the user must fix stay in a `BaseAlert` near the form. Styles use `<style scoped>` (the user skipped CSS Modules).
- **Language:** the app is English only. Do not add vue-i18n or another translation library (the user removed
  phase 36). Show API errors with the server's text (`error.detail ?? error.title`).
- **Bugs vs API errors:** `ErrorBoundary` (once, in `App.vue`) is only for bugs. Never throw an API error to reach it:
  use `useApi()` + `BaseAlert`.
- **Calling a child component:** props and events first. Only for an ACTION on the screen (focus, scroll) use
  `useTemplateRef` + `defineExpose`, and expose a function, never the element or the state.
- **Theme state:** `useTheme()` (`provideTheme()` is called once, in `App.vue`).
- **Theme:** colors only through the CSS variables in `ClientApp/src/assets/base.css` (light + dark); never a
  fixed color in a component. Exception: colors that are the user's data (project, tag). One per component → `v-bind()` in
  CSS; one per item of a `v-for` → `:style`.
- **Vertical slices:** one use case = one folder `Features/<Area>/<Slice>/` with one file per part, same as the
  user's Carter template: `<Slice>Command`/`<Slice>Query`, `...Validator`, `...Handler`, `<Slice>Response`,
  `<Slice>Endpoint` (+ `<Slice>Request` when the body differs from the command). Namespace = folder.
  Slices never call each other. See `Features/README.md`.
- **CQRS:** use `ICommand`/`IQuery` and their handlers in `Common/Cqrs`. Endpoints get the handler **injected
  directly** (e.g. `ICommandHandler<CreateProjectCommand, CreateProjectResponse> handler`). **No dispatcher, no MediatR.**
- **Decorators:** applied with our own `Decorate()` helper in `Common/Cqrs`. **Do not add Scrutor.**
- **Errors:** return `Result<T>` for expected failures; don't throw exceptions for them.
- **Logging:** inject `ILogger<T>` as usual; Serilog (configured in `appsettings.json`) writes to the console and
  `logs/`. Change sinks/levels in configuration, not in code.
- **Users:** ASP.NET Core Identity core only. Create users and check passwords through `UserManager<ApplicationUser>`;
  never hash or compare passwords by hand. The only role is `Admin`; no Identity UI, no `MapIdentityApi`.
- **Secrets:** never put a real secret (e.g. `Jwt:SigningKey`) in `appsettings.json`. Development's key lives in
  `appsettings.Development.json`; other environments use environment variables (`Jwt__SigningKey`).
- **Package versions:** keep the Microsoft ASP.NET Core / EF Core packages and the `dotnet-ef` tool on the same version.
  `Microsoft.Bcl.Cryptography` is in the `.csproj` only to force a fixed version of a vulnerable package (see the comment there).
  Check with `dotnet list package --vulnerable --include-transitive`.
- **Auth endpoints** (login, register) use `.RequireRateLimiting(RateLimitingExtensions.AuthPolicy)`.
- **Protected by default:** every `/api` endpoint requires a login; only public ones add `.AllowAnonymous()`.
  Handlers get the user from `ICurrentUser`, never from the request.
- **Admin endpoints** live in `Features/Admin/`, use routes `admin/...` and add
  `.RequireAuthorization(Policies.AdminOnly)`. Use the `Roles`/`Policies` constants, never role strings.
- **Database:** SQLite + EF Core. Queries use `AsNoTracking()` and project to DTOs.
- **Dates:** store and return UTC only (`...Utc` properties, `TimeProvider.GetUtcNow().UtcDateTime`); the
  `UtcDateTimeConverter` convention marks values read from SQLite as UTC. Calendar days use `DateOnly`.
- **Ownership:** handlers filter user data by `OwnerId == currentUser.Id`; someone else's item is a 404, never a 403.
  Items without an `OwnerId` (tasks) are owned through their parent:
  `db.Projects.Any(project => project.Id == task.ProjectId && project.OwnerId == currentUser.Id)`.
- **Files:** read and write uploaded files only through `IFileStorage` (`Infrastructure/Storage`), using the
  entity's `StoredFileName`; never build a path from a user's file name. Commands carry a `Stream`, not `IFormFile`.
  Any handler that deletes attachments or rows owning them (task, project) must also delete their files, after the commit.
- **Live connection:** only one per tab, opened by `useNotifications()` in `App.vue`; never open a second stream. A
  composable that opens something itself (connection, timer, listener) also closes it in `onUnmounted`.
- **Long-running responses** on the server must also end on `IHostApplicationLifetime.ApplicationStopping`.
- **Notifications:** publish with `NotificationHub.Publish(ownerId, new Notification(...))` only after the save
  succeeded, to the data owner only; event names come from `NotificationTypes` (never change a published name).
- **Caching:** only through `HybridCache`, and only where the user chose it (today: `GetDashboardStats`, 30 s).
  Cache keys always contain the user id, so one user never gets another user's data.
- **Enums** travel as strings in JSON (`JsonStringEnumConverter`); validate them with `IsInEnum()` (a number like
  `7` still deserializes). Required enums in a body are nullable + `NotNull()`, so a missing value is a 400.
- **Lists:** return `PagedResponse<T>` via `ToPagedResponseAsync()` (`Common/Paging`), always with a fixed order
  (add `ThenBy(Id)`); filters come from `[AsParameters] Query` and are validated (page ≥ 1, pageSize 1–50).
  Exception: short per-user **lookup lists** (e.g. `GET /api/tags`) return the whole list, unpaged.
- **Feature helpers:** code shared by slices of ONE feature (e.g. `ProjectRules`, `ProjectErrors`, `AuthErrors`) is `internal` and
  lives in that feature's folder; it holds rules/errors only, never a handler.
- **Endpoints:** each slice has a `<Slice>Endpoint : IEndpoint` class (own code, **no Carter**), `.WithName("<Slice>")`. Routes are written
  without `/api` (`MapEndpoints()` adds it); every endpoint documents itself with `.WithSummary()`,
  `.Produces<T>()` and `.ProducesValidationProblem()` / `.ProducesProblem()` for Scalar; endpoints only call their injected handler and turn the `Result` into an HTTP response.
- **Tests:** integration tests in `DailyTaskManager.Web.Tests/Features/<Area>/`, xUnit v3 + built-in `Assert`
  (no assertion library, no mocks). Use `IClassFixture<DailyTaskManagerFactory>`, a new user per test
  (`factory.CreateLoggedInClientAsync()`), and `TestContext.Current.CancellationToken`. Never point tests at
  `dailytasks.db`; change test settings only through `UseSetting` in the factory.
- **Frontend:** Vue 3.5 Composition API with `<script setup lang="ts">`, Pinia, Vue Router.
  Use CSS logical properties (`margin-inline-start`, not `margin-left`).

## Commands
Run from the solution root (`VUE_VSA_CQRS_MinimalAPI`):

```powershell
dotnet build DailyTaskManager.slnx
dotnet run --project DailyTaskManager.Web
dotnet test            # all integration tests (Microsoft.Testing.Platform, see global.json)

# EF Core migrations (local tool; run "dotnet tool restore" once after cloning)
dotnet ef migrations add <Name> --project DailyTaskManager.Web --output-dir Infrastructure/Data/Migrations
dotnet ef migrations list --project DailyTaskManager.Web
```

Frontend (from `DailyTaskManager.Web/ClientApp`, after phase 30):

```powershell
npm run type-check
npm run lint
npm run format     # Prettier: run it after changing files
npm run build
```

## Environment
- Windows 11, PowerShell
- .NET SDK 11.0.100 · Node.js v24.18.0 · npm 11.16.0
- API URL in development: `http://localhost:5200` · Vite: `http://localhost:5173`
