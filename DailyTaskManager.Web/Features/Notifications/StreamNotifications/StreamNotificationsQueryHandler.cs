using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using DailyTaskManager.Web.Common.Auth;
using DailyTaskManager.Web.Common.Cqrs;
using DailyTaskManager.Web.Common.Results;
using DailyTaskManager.Web.Infrastructure.Notifications;

namespace DailyTaskManager.Web.Features.Notifications.StreamNotifications;

/// <summary>
/// Returns the caller's live event stream. Nothing runs yet when Handle returns: the stream is an async
/// iterator that starts when the endpoint begins sending, and ends when the client disconnects or the server stops.
/// </summary>
public sealed class StreamNotificationsQueryHandler(
    NotificationHub hub,
    ICurrentUser currentUser,
    TimeProvider timeProvider,
    IHostApplicationLifetime lifetime) : IQueryHandler<StreamNotificationsQuery, IAsyncEnumerable<SseItem<object>>>
{
    public static readonly TimeSpan HeartbeatInterval = TimeSpan.FromSeconds(25);

    public Task<Result<IAsyncEnumerable<SseItem<object>>>> Handle(
        StreamNotificationsQuery query,
        CancellationToken cancellationToken)
    {
        // Read the user id NOW, while we are surely inside the request.
        var userId = currentUser.Id;
        return Task.FromResult(Result.Success(StreamAsync(userId, CancellationToken.None)));
    }

    /// <summary>
    /// An async iterator: every "yield return" sends one event. [EnumeratorCancellation] receives the token
    /// of whoever enumerates it — the SSE result passes the request's token, which is cancelled when the
    /// browser tab is closed. Then "using" disposes the subscription: the hub forgets this connection.
    /// </summary>
    private async IAsyncEnumerable<SseItem<object>> StreamAsync(
        Guid userId,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        using var subscription = hub.Subscribe(userId);

        yield return new SseItem<object>(
            new StreamConnectedEvent(timeProvider.GetUtcNow().UtcDateTime, (int)HeartbeatInterval.TotalSeconds),
            "connected");

        while (!cancellationToken.IsCancellationRequested)
        {
            // Wait for a notification, but at most HeartbeatInterval.
            bool hasNotification;
            using (var timeout = CancellationTokenSource.CreateLinkedTokenSource(
                cancellationToken, lifetime.ApplicationStopping))
            {
                timeout.CancelAfter(HeartbeatInterval);
                try
                {
                    hasNotification = await subscription.Reader.WaitToReadAsync(timeout.Token);
                    if (!hasNotification)
                    {
                        yield break;   // the hub closed the channel
                    }
                }
                catch (OperationCanceledException)
                {
                    // The wait was cancelled. That is normal here, and there are three possible reasons:
                    // 1. The client left (page refreshed, tab closed, logged out): end the stream.
                    // 2. The server is stopping (Ctrl+C, new deployment): end the stream too, otherwise the server
                    //    would wait 30 seconds for this "unfinished" request. The Vue client connects again by itself.
                    if (cancellationToken.IsCancellationRequested || lifetime.ApplicationStopping.IsCancellationRequested)
                    {
                        yield break;
                    }

                    // 3. Only the 25-second timeout fired: the client is still there, send a heartbeat.
                    hasNotification = false;
                }
            }

            if (!hasNotification)
            {
                yield return new SseItem<object>(new StreamHeartbeatEvent(timeProvider.GetUtcNow().UtcDateTime), "heartbeat");
                continue;
            }

            // Send everything that is waiting. The SSE "event:" name = the notification's type.
            while (subscription.Reader.TryRead(out var notification))
            {
                yield return new SseItem<object>(notification, notification.Type);
            }
        }
    }
}
