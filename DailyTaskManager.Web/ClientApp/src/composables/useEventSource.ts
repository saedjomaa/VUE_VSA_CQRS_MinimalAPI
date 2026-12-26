import { onUnmounted, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { readServerSentEvents, type ServerSentEvent } from '@/utils/serverSentEvents'

/** Wait 1 s before the first new try, then 2, 4, 8 ... at most 30 s: don't hammer a server that is down. */
const FIRST_RETRY_MS = 1_000
const MAX_RETRY_MS = 30_000

/** The server sends at least a heartbeat every 25 s. Nothing at all for 60 s = the connection is dead. */
const MAX_SILENCE_MS = 60_000

export interface UseEventSourceOptions {
  /** Connected while this is true, e.g. while the user is logged in. */
  enabled: MaybeRefOrGetter<boolean>
  /** Called for every event that arrives. */
  onEvent: (event: ServerSentEvent) => void
}

/**
 * Composable: keeps ONE live connection to the server open, and opens it again when it breaks.
 *
 *   useEventSource(notificationsApi.openStream, { enabled: isAuthenticated, onEvent: (event) => ... })
 *
 * Named after the browser's own EventSource, which does the same job but can't send an Authorization header.
 */
export function useEventSource(
  openStream: (signal: AbortSignal) => Promise<ReadableStream<Uint8Array>>,
  { enabled, onEvent }: UseEventSourceOptions,
): void {
  // AbortController = CancellationTokenSource in C#; its signal = the CancellationToken.
  let controller: AbortController | null = null

  function start(): void {
    stop()
    controller = new AbortController()
    void listen(controller.signal) // not awaited: it runs in the background until stop()
  }

  function stop(): void {
    controller?.abort()
    controller = null
  }

  async function listen(stopSignal: AbortSignal): Promise<void> {
    let retryDelay = FIRST_RETRY_MS

    while (!stopSignal.aborted) {
      const connection = new AbortController()
      let silenceTimer = setTimeout(() => connection.abort(), MAX_SILENCE_MS)

      try {
        // AbortSignal.any: closed by stop() OR by the silence timer (C#: CreateLinkedTokenSource).
        const stream = await openStream(AbortSignal.any([stopSignal, connection.signal]))

        for await (const event of readServerSentEvents(stream)) {
          // Something arrived: the connection is alive. Start both waiting times from the beginning.
          clearTimeout(silenceTimer)
          silenceTimer = setTimeout(() => connection.abort(), MAX_SILENCE_MS)
          retryDelay = FIRST_RETRY_MS
          onEvent(event)
        }
      } catch (error) {
        if (!stopSignal.aborted) {
          console.warn('Live connection lost, trying again.', error)
        }
      } finally {
        clearTimeout(silenceTimer)
        connection.abort() // never leave a half-used connection open
      }

      if (!stopSignal.aborted) {
        await new Promise((resolve) => setTimeout(resolve, retryDelay))
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS)
      }
    }
  }

  // Log in → connect. Log out → disconnect. immediate: also check right now, not only on the next change.
  watch(
    () => toValue(enabled),
    (isEnabled) => (isEnabled ? start() : stop()),
    { immediate: true },
  )

  // Lifecycle hook: the component that uses this composable is removed → close the connection (C#: Dispose).
  // Vue stops the watch above by itself, but it knows nothing about our connection.
  onUnmounted(stop)
}
