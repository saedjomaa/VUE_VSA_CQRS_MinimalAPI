using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Features.Auth.Login;
using DailyTaskManager.Web.Features.Auth.Register;
using DailyTaskManager.Web.Tests.Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DailyTaskManager.Web.Tests.Features.Auth;

/// <summary>
/// Tests of the refresh-token session: login sets the HttpOnly cookie, refresh rotates it, logout revokes it.
/// The client handles cookies BY HAND here (HandleCookies = false), so each test decides exactly which cookie
/// it sends, e.g. an old one.
/// </summary>
public sealed class SessionTests(DailyTaskManagerFactory factory) : IClassFixture<DailyTaskManagerFactory>
{
    private readonly CancellationToken _cancellationToken = TestContext.Current.CancellationToken;

    // https: the cookie is "Secure", and a real client never sends a Secure cookie over plain http.
    private HttpClient CreateClient() => factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        HandleCookies = false
    });

    [Fact]
    public async Task Login_sets_a_secure_HttpOnly_refresh_cookie()
    {
        var client = CreateClient();

        var response = await LoginAsync(client, await RegisterAsync(client));

        var setCookie = Assert.Single(response.Headers.GetValues("Set-Cookie"));
        Assert.StartsWith($"{RefreshTokenCookie.Name}=", setCookie);
        Assert.Contains("httponly", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("secure", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("path=/api/auth", setCookie, StringComparison.OrdinalIgnoreCase);

        // The refresh token is ONLY in the cookie, never in the JSON body.
        var body = await response.Content.ReadAsStringAsync(_cancellationToken);
        Assert.DoesNotContain(ReadRefreshCookie(response), body);
    }

    [Fact]
    public async Task Refresh_with_the_cookie_returns_a_new_access_token_and_a_new_cookie()
    {
        var client = CreateClient();
        var email = await RegisterAsync(client);
        var oldCookie = ReadRefreshCookie(await LoginAsync(client, email));

        var response = await RefreshAsync(client, oldCookie);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var session = await response.Content.ReadFromJsonAsync<LoginResponse>(_cancellationToken);
        Assert.False(string.IsNullOrWhiteSpace(session!.AccessToken));
        Assert.Equal(email, session.User.Email);
        Assert.NotEqual(oldCookie, ReadRefreshCookie(response));   // rotated

        // The new access token works.
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
        var me = await client.GetAsync("/api/auth/me", _cancellationToken);
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
    }

    [Fact]
    public async Task A_refresh_token_works_only_once()
    {
        var client = CreateClient();
        var oldCookie = ReadRefreshCookie(await LoginAsync(client, await RegisterAsync(client)));
        await RefreshAsync(client, oldCookie);

        var again = await RefreshAsync(client, oldCookie);

        Assert.Equal(HttpStatusCode.Unauthorized, again.StatusCode);
        Assert.Equal("Auth.SessionExpired", await again.ReadErrorCodeAsync());
    }

    [Theory]
    [InlineData(null)]                  // no cookie at all
    [InlineData("not-a-real-token")]    // a made-up value
    public async Task Refresh_without_a_valid_cookie_returns_401(string? cookie)
    {
        var client = CreateClient();

        var response = await RefreshAsync(client, cookie);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Auth.SessionExpired", await response.ReadErrorCodeAsync());
    }

    [Fact]
    public async Task After_logout_the_cookie_no_longer_works()
    {
        var client = CreateClient();
        var cookie = ReadRefreshCookie(await LoginAsync(client, await RegisterAsync(client)));

        var logout = await SendWithCookieAsync(client, "/api/auth/logout", cookie);
        var refresh = await RefreshAsync(client, cookie);

        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        // The answer tells the browser to delete the cookie (an expiry date in the past).
        Assert.Contains("expires=Thu, 01 Jan 1970", Assert.Single(logout.Headers.GetValues("Set-Cookie")),
            StringComparison.OrdinalIgnoreCase);
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }

    private async Task<string> RegisterAsync(HttpClient client)
    {
        var email = TestUsers.NewEmail();
        var response = await client.PostAsJsonAsync("/api/auth/register",
            new RegisterCommand("Session User", email, TestUsers.Password), _cancellationToken);
        response.EnsureSuccessStatusCode();
        return email;
    }

    private async Task<HttpResponseMessage> LoginAsync(HttpClient client, string email)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new LoginCommand(email, TestUsers.Password), _cancellationToken);
        response.EnsureSuccessStatusCode();
        return response;
    }

    private Task<HttpResponseMessage> RefreshAsync(HttpClient client, string? cookie) =>
        SendWithCookieAsync(client, "/api/auth/refresh", cookie);

    private Task<HttpResponseMessage> SendWithCookieAsync(HttpClient client, string url, string? cookie)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url);
        if (cookie is not null)
        {
            request.Headers.Add("Cookie", $"{RefreshTokenCookie.Name}={cookie}");
        }
        return client.SendAsync(request, _cancellationToken);
    }

    /// <summary>The value of "dtm_refresh=VALUE; expires=...; path=/api/auth; secure; samesite=strict; httponly".</summary>
    private static string ReadRefreshCookie(HttpResponseMessage response)
    {
        var setCookie = response.Headers.GetValues("Set-Cookie")
            .Single(header => header.StartsWith($"{RefreshTokenCookie.Name}=", StringComparison.Ordinal));
        return setCookie[(RefreshTokenCookie.Name.Length + 1)..setCookie.IndexOf(';')];
    }
}
