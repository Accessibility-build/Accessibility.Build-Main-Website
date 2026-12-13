"use client"

import { useEffect } from "react"
// Type only, erased at build time. The library itself is downloaded by
// loadLibrary() below, and only once a visitor has allowed analytics.
import type { PostHog } from "posthog-js"
import { connectAnalytics, discardQueuedAnalytics } from "@/lib/analytics/capture"
import { getConsentSnapshot, useAnalyticsConsent } from "@/lib/analytics/consent"
import { PostHogUserSync } from "@/components/posthog-user-sync"

const TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN

/** The library, once posthog.init() has run in this page session. Null until then. */
let client: PostHog | null = null

/** The download, shared so the library is fetched once per page session. */
let library: Promise<PostHog> | null = null

function loadLibrary() {
  library ??= import("posthog-js")
    .then((module) => module.default)
    .catch((error: unknown) => {
      // Offline or blocked: forget the failed attempt so a later one can retry.
      library = null
      throw error
    })
  return library
}

/**
 * Remove every PostHog cookie and localStorage entry.
 *
 * Needed because visitors were tracked before this gate existed, so returning
 * visitors can arrive with a `ph_<token>_posthog` cookie already set. Declining
 * has to clear it, not merely stop sending new events.
 */
function isPostHogKey(key: string) {
  return key.startsWith("ph_") || key.startsWith("__ph_") || key.includes("posthog")
}

function purgePostHogStorage() {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (isPostHogKey(key)) {
        window.localStorage.removeItem(key)
      }
    }
    for (const cookie of document.cookie.split("; ")) {
      const name = cookie.split("=")[0]
      if (isPostHogKey(name)) {
        // Expire on this host and on the parent domain, path-wide.
        document.cookie = `${name}=; Max-Age=0; path=/`
        document.cookie = `${name}=; Max-Age=0; path=/; domain=${window.location.hostname}`
        document.cookie = `${name}=; Max-Age=0; path=/; domain=.${window.location.hostname}`
      }
    }
  } catch {
    // Storage can be unavailable (Safari private mode); nothing to clean up.
  }
}

/**
 * Loads PostHog only after the visitor has explicitly allowed analytics.
 *
 * PostHog used to be initialised from `instrumentation-client.ts`, which Next.js
 * executes on every page load with no way to consult the consent banner. That
 * meant autocapture, exception capture and session recording all started for
 * visitors who had not answered the banner — or who had actively declined.
 * Google Analytics was already gated this way; PostHog now uses the same gate.
 *
 * The library is also only downloaded after that choice. It used to be a
 * static import, which shipped it to every visitor on every page whether or
 * not it was ever initialised. Components record events through
 * lib/analytics/capture.ts, which queues the few calls made while the library
 * is still on its way.
 */
export function PostHogProvider() {
  const consent = useAnalyticsConsent()

  useEffect(() => {
    if (!TOKEN) return

    if (consent === "accepted") {
      if (client) {
        // Re-accepting after a decline: restore persistence, then resume.
        client.set_config({ persistence: "localStorage+cookie" })
        client.opt_in_capturing()
        return
      }
      let cancelled = false
      void loadLibrary().then(
        (posthog) => {
          // The choice can change while the library downloads. Only an
          // "accepted" that still stands may start it, and only once.
          if (cancelled || client || getConsentSnapshot() !== "accepted") return
          posthog.init(TOKEN, {
            api_host: "/ingest",
            ui_host: "https://us.posthog.com",
            defaults: "2026-01-30",
            capture_exceptions: true,
            // The banner asks to "allow analytics". Session replay records what a
            // visitor does on screen, which is a bigger ask than analytics and is
            // not what they agreed to, so it stays off.
            disable_session_recording: true,
            persistence: "localStorage+cookie",
            debug: process.env.NODE_ENV === "development",
            // The admin portal is the owner's own tool, not visitor behaviour.
            before_send: (event) => (window.location.pathname.startsWith("/admin") ? null : event),
          })
          client = posthog
          connectAnalytics(posthog)
        },
        () => {
          // The download failed (offline, blocked). Analytics is optional, and
          // the next page load tries again.
        },
      )
      return () => {
        cancelled = true
      }
    }

    // Not accepted: either undecided ("unresolved"/null) or declined.
    // Nothing recorded while the library was downloading may be sent now.
    discardQueuedAnalytics()
    if (client) {
      // Order matters. Switching persistence to memory first stops the SDK
      // writing to cookies/localStorage, otherwise it re-creates the very
      // entries purgePostHogStorage() removes on the next tick.
      client.set_config({ persistence: "memory" })
      client.opt_out_capturing()
      client.reset()
    }
    if (consent === "rejected") {
      purgePostHogStorage()
    }
  }, [consent])

  // Only tie analytics events to a signed-in user once analytics is allowed.
  return consent === "accepted" ? <PostHogUserSync /> : null
}
