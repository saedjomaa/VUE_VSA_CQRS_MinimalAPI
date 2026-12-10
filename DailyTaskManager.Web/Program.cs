using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Diagnostics;
using DailyTaskManager.Web.Common.Endpoints;
using DailyTaskManager.Web.Common.Errors;
using DailyTaskManager.Web.Common.RateLimiting;
using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Infrastructure.Data;
using DailyTaskManager.Web.Infrastructure.Notifications;
using DailyTaskManager.Web.Infrastructure.Storage;
using Microsoft.AspNetCore.OpenApi;
using Scalar.AspNetCore;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// Serilog replaces the built-in logging output. Our code still uses the standard ILogger;
// Serilog only decides WHERE logs go: the console and daily files in logs/ (see "Serilog" in appsettings.json).
builder.Services.AddSerilog((services, logging) => logging
    .ReadFrom.Configuration(builder.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext());

// Builds the OpenAPI document: a machine-readable description of every endpoint.
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, _, _) =>
    {
        document.Info.Title = "Daily Task Manager API";
        return Task.CompletedTask;
    });

    // Tells OpenAPI/Scalar that the API uses "Authorization: Bearer {token}", so Scalar shows a field
    // where you paste the token from /api/auth/login.
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
    options.AddOperationTransformer<BearerSecuritySchemeTransformer>();
    // (Schema names: every type already has a unique name, e.g. "GetServerTimeResponse", so the defaults are fine.)
});

// Gives every error response the standard ProblemDetails shape,
// plus the request's correlation id so a user can report it and we can find its logs.
builder.Services.AddProblemDetails(options =>
    options.CustomizeProblemDetails = context =>
        context.ProblemDetails.Extensions["correlationId"] = context.HttpContext.TraceIdentifier);

// Turns unexpected exceptions into a logged, safe 500 ProblemDetails.
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Health checks: /health answers "Healthy" or "Unhealthy" for monitoring tools (Docker, Kubernetes, Azure, ...).
// AddDatabase() below adds a database check to it.
builder.Services.AddHealthChecks();

// EF Core + SQLite (connection string "Database" in appsettings.json).
builder.Services.AddDatabase(builder.Configuration, builder.Environment);

// Uploaded attachment files: a folder on disk ("FileStorage:RootPath" in appsettings.json).
builder.Services.AddFileStorage();

// Live notifications (Server-Sent Events): ONE hub for the whole app, it holds the open connections.
builder.Services.AddSingleton<NotificationHub>();

// HybridCache: an in-memory cache (and optionally a shared one such as Redis, not used here) with
// "stampede protection": when many requests ask for the same missing key at once, only one computes it.
// Each use chooses its own expiration (GetDashboardStats: 30 seconds).
builder.Services.AddHybridCache();

// JSON: enums as their names ("status": "InProgress"), not as numbers ("status": 1).
// Clearer for the client, and stored numbers can change order without breaking the API.
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter()));

// The system clock, injected wherever the current time is needed (testable, unlike DateTime.Now).
builder.Services.AddSingleton(TimeProvider.System);

// ASP.NET Core Identity (users only): UserManager hashes passwords, enforces the password rules,
// keeps emails unique and locks accounts after too many failed logins.
builder.Services.AddUserIdentity();

// JWTs: TokenService creates them at login, the JWT bearer handler checks them on every request,
// ICurrentUser tells handlers who is calling. Settings: "Jwt" in appsettings.
builder.Services.AddJwtAuthentication();

// Limits login/register attempts per IP address (429 Too Many Requests).
builder.Services.AddAuthRateLimiting(builder.Configuration);

// Registers every command/query handler and validator, wrapped by the logging and validation decorators.
builder.Services.AddCqrs(typeof(Program).Assembly);

// Registers every IEndpoint (one per slice) in this project.
builder.Services.AddEndpoints(typeof(Program).Assembly);

var app = builder.Build();

// First: gives the request its correlation id, so every log line after it (including the
// request-logging line below and the exception handler) carries the same id.
app.UseMiddleware<CorrelationIdMiddleware>();

// One log line per HTTP request: "HTTP GET /api/server/time responded 200 in 12.3 ms".
app.UseSerilogRequestLogging();

// Catches exceptions thrown by everything after it.
app.UseExceptionHandler();

// Error responses WITHOUT a body (e.g. 401 from authentication, 404 for an unknown route)
// get a ProblemDetails body too, so the Vue app always receives the same error shape.
app.UseStatusCodePages();

// Serves the built Vue app from wwwroot (index.html, JS, CSS). Only after "dotnet publish": in Development,
// wwwroot is empty and Vite serves the Vue app itself (SpaProxy sends the browser there).
app.UseStaticFiles();

// Applies the rate-limiting policies of the endpoints that ask for one (.RequireRateLimiting).
app.UseRateLimiter();

// Reads the "Authorization: Bearer ..." header and sets HttpContext.User (who is calling).
app.UseAuthentication();

// Refuses requests to endpoints that require a login when there is no valid user (401).
app.UseAuthorization();

// API documentation, only in Development:
//   /openapi/v1.json → the OpenAPI document (JSON)
//   /scalar          → Scalar, an interactive UI to read and try the API
if (app.Environment.IsDevelopment())
{
    // Creates/updates the SQLite database from the migrations. Development only: in production,
    // migrations are applied on purpose by a deployment step, not silently at startup.
    await app.Services.MigrateDatabaseAsync();

    app.MapOpenApi();
    app.MapScalarApiReference(options => options
        .WithTitle("Daily Task Manager API")
        .AddPreferredSecuritySchemes(BearerSecuritySchemeTransformer.SchemeName));
}

// Outside /api on purpose: it is for infrastructure, not for the Vue app.
app.MapHealthChecks("/health");

// Maps every slice's endpoint under /api.
app.MapEndpoints();

// The Vue app is a SPA: the browser may ask for /projects/42 directly (a refresh, a bookmark), and that URL is
// a Vue Router page, not a file. Every such address gets index.html, and Vue Router shows the right page.
// Fallbacks run only when no other endpoint matches. An unknown /api/... address must stay a real 404
// (ProblemDetails), not index.html, so it gets its own, more specific fallback first.
app.MapFallback("api/{**path}", () => TypedResults.NotFound());
app.MapFallbackToFile("index.html");

app.Run();
