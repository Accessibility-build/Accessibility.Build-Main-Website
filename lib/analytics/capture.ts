import type { PostHog, Properties } from "posthog-js"
import { getConsentSnapshot } from "@/lib/analytics/consent"

/**
 * Product analytics calls for client components. Import these instead of
 * `posthog-js`.
 *
 * A static `import posthog from "posthog-js"` puts the whole library (about
 * 74 KB transferred, 221 KB parsed) in the bundle of every page that renders
 * the component, including for visitors who never allow analytics. The library
 * is now downloaded only after a visitor allows analytics
 * (components/analytics/posthog-provider.tsx), and these functions stand in
 * for it until then:
 *
 * - no consent: the call does nothing;
 * - consent given, library still downloading: the call waits in a short queue
 *   and is replayed in order, with its original time, once the library is ready;
 * - library ready: the call goes straight through.
 *
 * The `import type` above is erased at build time, so this module adds nothing
 * to a bundle beyond its own few lines.
 */

const TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN

/** Enough for the clicks a visitor can make while the library downloads; never grows past this. */
const MAX_QUEUED = 20

type QueuedCall =
  | { kind: "capture"; event: string; properties?: Properties; at: Date }
  | { kind: "identify"; id: string; properties?: Properties }
  | { kind: "reset" }

/** The initialised library, handed over by the provider. Null until then. */
let client: PostHog | null = null
let queue: QueuedCall[] = []

/** Analytics is configured, this is a browser, and the visitor's stored choice is "accepted". */
function allowed() {
  return typeof window !== "undefined" && Boolean(TOKEN) && getConsentSnapshot() === "accepted"
}

function enqueue(call: QueuedCall) {
  if (queue.length < MAX_QUEUED) queue.push(call)
}

/** Record a custom event. */
export function capture(event: string, properties?: Properties) {
  if (!allowed()) return
  if (client) client.capture(event, properties)
  else enqueue({ kind: "capture", event, properties, at: new Date() })
}

/** Tie this browser's events to a signed-in user. */
export function identify(id: string, properties?: Properties) {
  if (!allowed()) return
  if (client) client.identify(id, properties)
  else enqueue({ kind: "identify", id, properties })
}

/** Forget the identified user, for example after sign-out. */
export function reset() {
  if (!allowed()) return
  if (client) client.reset()
  else enqueue({ kind: "reset" })
}

/**
 * For the provider only: the library has loaded and `init()` has run. Replays
 * whatever was queued while it downloaded.
 */
export function connectAnalytics(instance: PostHog) {
  client = instance
  const calls = queue
  queue = []
  for (const call of calls) {
    if (call.kind === "capture") instance.capture(call.event, call.properties, { timestamp: call.at })
    else if (call.kind === "identify") instance.identify(call.id, call.properties)
    else instance.reset()
  }
}

/**
 * For the provider only: consent was withdrawn (or never given), so nothing
 * that was waiting may be sent later.
 */
export function discardQueuedAnalytics() {
  queue = []
}
