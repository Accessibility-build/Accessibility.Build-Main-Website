/**
 * Reads the "data: {json}" event stream the AI tool routes send. Network chunks end wherever the
 * network likes: in the middle of a line, of a JSON string, or of a multi-byte character. This
 * parser keeps the unfinished tail between reads, so an event is only parsed once all of it is here.
 *
 *   const parser = createSseJsonParser<MyEvent>()
 *   for (;;) {
 *     const { done, value } = await reader.read()
 *     if (done) break
 *     for (const event of parser.push(value)) handle(event)
 *   }
 *   for (const event of parser.flush()) handle(event)
 */
export interface SseJsonParser<Event> {
  /** Adds a chunk and returns every event it completed, in order. */
  push(chunk: Uint8Array | string): Event[]
  /** Call once the stream has ended: returns a last event that arrived without its closing blank line. */
  flush(): Event[]
  /** Lines that looked like events but were not valid JSON. A healthy stream leaves this at 0. */
  readonly malformed: number
}

export function createSseJsonParser<Event = unknown>(): SseJsonParser<Event> {
  // One decoder for the whole stream: with `stream: true` it holds back the first bytes of a
  // character that was split across two chunks instead of emitting a replacement character.
  const decoder = new TextDecoder()
  let buffer = ""
  let malformed = 0

  function parseBlock(block: string, events: Event[]) {
    // An event is one or more "data:" lines; several are joined with a line break (the SSE rule).
    const data: string[] = []
    for (const line of block.split("\n")) {
      if (!line.startsWith("data:")) continue
      data.push(line.slice(line.charAt(5) === " " ? 6 : 5))
    }
    if (data.length === 0) return
    const payload = data.join("\n")
    if (!payload.trim()) return
    try {
      events.push(JSON.parse(payload) as Event)
    } catch {
      malformed += 1
    }
  }

  function drain(final: boolean): Event[] {
    const events: Event[] = []
    // Events are separated by a blank line. Normalising line endings first means a "\r\n" pair
    // split across two chunks is still seen as one line break: a trailing "\r" is held back.
    let text = buffer
    let held = ""
    if (!final && text.endsWith("\r")) {
      held = "\r"
      text = text.slice(0, -1)
    }
    text = text.replace(/\r\n?/g, "\n")
    let boundary = text.indexOf("\n\n")
    while (boundary !== -1) {
      parseBlock(text.slice(0, boundary), events)
      text = text.slice(boundary + 2)
      boundary = text.indexOf("\n\n")
    }
    if (final) {
      parseBlock(text, events)
      buffer = ""
    } else {
      buffer = text + held
    }
    return events
  }

  return {
    push(chunk) {
      buffer += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true })
      return drain(false)
    },
    flush() {
      buffer += decoder.decode()
      return drain(true)
    },
    get malformed() {
      return malformed
    },
  }
}

/** Parses a complete event stream in one go. */
export function parseSseJson<Event = unknown>(text: string): Event[] {
  const parser = createSseJsonParser<Event>()
  return [...parser.push(text), ...parser.flush()]
}
