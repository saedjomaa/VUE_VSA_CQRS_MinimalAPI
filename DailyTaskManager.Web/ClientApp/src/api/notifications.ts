import { http } from './http'
import type { Guid, IsoDateString } from './types'

/** Matches the C# Notification record: the "data:" of every real notification. */
export interface TaskNotification {
  type: string
  projectId: Guid
  taskId: Guid
  taskTitle: string
  message: string
  occurredAtUtc: IsoDateString
}

export const notificationsApi = {
  /**
   * GET /api/notifications/stream → an answer that never ends: the server keeps it open and writes a new event
   * into it whenever something happens. We get the open stream itself, and read it piece by piece.
   * Going through `http` gives us the bearer token and the "401 → refresh → try again" for free.
   */
  async openStream(signal: AbortSignal): Promise<ReadableStream<Uint8Array>> {
    const response = await http.get<ReadableStream<Uint8Array>>('/notifications/stream', {
      // axios normally waits for the END of an answer. With the browser's fetch underneath and
      // responseType "stream", it hands us the answer as soon as it STARTS.
      adapter: 'fetch',
      responseType: 'stream',
      headers: { Accept: 'text/event-stream' },
      timeout: 0, // no 30-second limit: this request is supposed to stay open
      signal, // signal.abort() closes the connection
    })
    return response.data
  },
}
