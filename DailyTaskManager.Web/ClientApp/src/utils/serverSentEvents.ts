/** One message of a Server-Sent Events stream. */
export interface ServerSentEvent {
  /** The "event:" line, e.g. "task-created". */
  event: string
  /** The "data:" line: a text, in our API always JSON. */
  data: string
}

/**
 * Turns the raw bytes of a stream into events, one by one, as they arrive. On the wire an event is a few lines of
 * text, and an EMPTY line ends it:
 *
 *   event: task-created
 *   data: {"taskTitle":"Buy milk","message":"New task."}
 *
 * "async function*" is an async generator: the same idea as a C# method that returns IAsyncEnumerable<T> and uses
 * "yield return". The caller reads it with "for await (const event of ...)" (C#: await foreach).
 */
export async function* readServerSentEvents(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<ServerSentEvent> {
  const reader = stream.getReader()
  const decoder = new TextDecoder() // bytes → text
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read() // waits until the server sends something
    if (done) {
      return // the server closed the stream
    }

    // The network cuts the text anywhere: a piece can hold half an event, or three events. So we collect the text,
    // take out the complete events, and keep the unfinished rest for the next piece.
    buffer += decoder.decode(value, { stream: true })
    const blocks = buffer.split('\n\n')
    buffer = blocks.pop() ?? ''

    for (const block of blocks) {
      yield parseBlock(block)
    }
  }
}

function parseBlock(block: string): ServerSentEvent {
  const result: ServerSentEvent = { event: 'message', data: '' }

  for (const line of block.split('\n')) {
    if (line.startsWith('event: ')) {
      result.event = line.slice('event: '.length)
    } else if (line.startsWith('data: ')) {
      result.data += line.slice('data: '.length)
    }
  }

  return result
}
