"use client"

import { useEffect, useState } from "react"
import { RefreshCw } from "lucide-react"
import type { WebhookHealth } from "@/lib/admin/billing"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AdminDodoProducts } from "./admin-dodo-products"
import { regionClass, sectionHeading, td, th, when } from "./admin-billing-operations-client"

interface Status {
  environment: string
  url: string
  endpoint: { id: string; disabled: boolean } | null
  secretConfigured: boolean
}

const ENDPOINT = "/api/admin/billing/dodo-webhook"
const alertClass = "rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200"
const STATUS_WORDS: Record<string, string> = { processed: "Processed", processing: "Processing", failed: "Failed" }

/** "4 minutes ago", for a time already in the past. */
function age(iso: string | null, now: number) {
  if (!iso) return "never"
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))
  if (minutes < 1) return "under a minute ago"
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`
  const days = Math.floor(hours / 24)
  return `${days} days ago`
}

/** The last 20 Dodo webhook events and how many are stuck. Reads our database only, so it works without the API key. */
function WebhookHealthPanel() {
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<{ nonce: number; data: WebhookHealth | null; error: string; at: number }>({ nonce: -1, data: null, error: "", at: 0 })
  useEffect(() => {
    let stale = false
    fetch(`${ENDPOINT}?view=health`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(payload.error || "Webhook health could not be loaded")
        if (!stale) setState({ nonce, data: payload as WebhookHealth, error: "", at: Date.now() })
      })
      .catch((error: unknown) => {
        if (!stale) setState((previous) => ({ ...previous, nonce, error: error instanceof Error ? error.message : "Webhook health could not be loaded" }))
      })
    return () => {
      stale = true
    }
  }, [nonce])
  const loading = state.nonce !== nonce
  const { data, at } = state

  return (
    <section aria-labelledby="dodo-health-h" className="space-y-4 rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="dodo-health-h" className={sectionHeading}>Dodo webhook health</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setNonce((value) => value + 1)} aria-disabled={loading || undefined}>
          <RefreshCw className={cn(loading && "animate-spin")} aria-hidden="true" />
          Refresh webhook health
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Every payment, refund and dispute reaches the site as a Dodo webhook. A delivery that stays in &quot;processing&quot; for more than 2 minutes died part way: the next Dodo retry takes it over. If none comes, find the event in the Dodo dashboard and send it again.
      </p>
      {!loading && state.error ? <p role="alert" className={alertClass}>{state.error}</p> : null}
      <p role="status" className={cn("text-sm text-foreground", !loading && data && "sr-only")}>
        {loading ? "Loading webhook health…" : data ? `${data.stuckProcessing} stuck in processing. ${data.failed} failed.` : ""}
      </p>
      {data ? (
        <>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={cn("rounded-lg border p-4", data.stuckProcessing > 0 && "border-2 border-amber-700 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50")}>
              <dt className="text-sm font-medium">Stuck in processing</dt>
              <dd className="mt-1 text-2xl font-semibold">{data.stuckProcessing}</dd>
              <dd className="mt-1 text-sm">{data.processing} being processed in all, stuck or not.</dd>
            </div>
            <div className="rounded-lg border p-4 text-foreground">
              <dt className="text-sm font-medium">Failed</dt>
              <dd className="mt-1 text-2xl font-semibold">{data.failed}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">Dodo retries a failed delivery on its own.</dd>
            </div>
            <div className="rounded-lg border p-4 text-foreground">
              <dt className="text-sm font-medium">Last event received</dt>
              <dd className="mt-1 text-lg font-semibold">{age(data.lastReceivedAt, at)}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{when(data.lastReceivedAt)}</dd>
            </div>
            <div className="rounded-lg border p-4 text-foreground">
              <dt className="text-sm font-medium">Events received in all</dt>
              <dd className="mt-1 text-2xl font-semibold">{data.total.toLocaleString("en-GB")}</dd>
            </div>
          </dl>
          {data.events.length ? (
            <div role="region" aria-labelledby="dodo-health-cap" tabIndex={0} className={regionClass}>
              <table className="w-full min-w-[52rem] text-left text-sm">
                <caption id="dodo-health-cap" className="px-3 py-3 text-left font-semibold text-foreground">
                  The last {data.events.length} Dodo webhook events, newest first
                </caption>
                <thead className="bg-muted text-foreground">
                  <tr>
                    <th scope="col" className={th}>Received</th>
                    <th scope="col" className={th}>Type</th>
                    <th scope="col" className={th}>Processing</th>
                    <th scope="col" className={th}>Error or note</th>
                    <th scope="col" className={th}>Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.events.map((event) => (
                    <tr key={event.eventId}>
                      <td className={cn(td, "whitespace-nowrap")}>
                        {age(event.createdAt, at)}
                        <time dateTime={event.createdAt} className="block text-muted-foreground">{when(event.createdAt)}</time>
                      </td>
                      <th scope="row" className={cn(td, "text-left font-medium text-foreground")}>
                        {event.eventType}
                        <span className="block break-all font-normal text-muted-foreground">{event.eventId}</span>
                      </th>
                      <td className={cn(td, event.stuck || event.processingStatus === "failed" ? "font-semibold text-red-800 dark:text-red-300" : "text-foreground")}>
                        {event.stuck ? "Stuck in processing" : STATUS_WORDS[event.processingStatus] ?? event.processingStatus}
                      </td>
                      <td className={cn(td, "break-words")}>{event.errorMessage ?? "None"}</td>
                      <td className={cn(td, "break-all")}>{event.orderId ?? "None"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-foreground">No Dodo webhook has been received yet.</p>
          )}
        </>
      ) : null}
    </section>
  )
}

/** Dodo Payments: webhook health, then the one-off setup (API key, webhook endpoint, signing secret) and product sync. */
export function AdminDodoSetup() {
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState("")
  const [secret, setSecret] = useState("")
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState("")
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let stale = false
    fetch(ENDPOINT, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (stale) return
        if (!res.ok) return setError(data.error || "Could not reach Dodo")
        setError("")
        setStatus(data)
      })
      .catch(() => {
        if (!stale) setError("Could not reach Dodo")
      })
    return () => {
      stale = true
    }
  }, [nonce])

  async function setup() {
    if (busy) return
    setBusy(true)
    setError("")
    const res = await fetch(ENDPOINT, { method: "POST" })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return setError(data.error || "Webhook setup failed")
    setSecret(data.secret)
    setNonce((value) => value + 1)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(secret)
      setCopied("Copied to the clipboard.")
    } catch {
      setCopied("Copy failed: select the text and copy it.")
    }
  }

  const keyMissing = error.includes("DODO_PAYMENTS_API_KEY")
  return (
    <div className="space-y-8">
      <WebhookHealthPanel />
      <section aria-labelledby="dodo-setup-h" className="space-y-4 rounded-xl border p-5">
        <h2 id="dodo-setup-h" className={sectionHeading}>Dodo Payments setup</h2>
        <p className="text-sm text-muted-foreground">Done once in test mode, then again after switching to live keys.</p>
        <ol className="list-decimal space-y-3 pl-6 text-foreground">
          <li>
            <strong>API key.</strong>{" "}
            {keyMissing ? (
              <>Not set. In the Dodo dashboard open Developer, then API Keys, create a test key, and add it as <code>DODO_PAYMENTS_API_KEY</code> in <code>.env.local</code> and on Vercel. Then reload this page.</>
            ) : status ? (
              <>Set ({status.environment === "live_mode" ? "live mode" : "test mode"}).</>
            ) : error ? (
              <>Could not check: {error}</>
            ) : (
              <>Checking…</>
            )}
          </li>
          <li>
            <strong>Webhook endpoint.</strong>{" "}
            {status?.endpoint ? (
              <>Registered: <code className="break-all">{status.url}</code>{status.endpoint.disabled ? " (disabled in Dodo: enable it there)" : ""}.</>
            ) : status ? (
              <>Not registered yet. Use the button below.</>
            ) : (
              <>Needs the API key first.</>
            )}
          </li>
          <li>
            <strong>Signing secret on this deployment.</strong>{" "}
            {status?.secretConfigured ? <>Set.</> : <>Not set. Press the button, then add the secret as <code>DODO_PAYMENTS_WEBHOOK_KEY</code> in <code>.env.local</code> and on Vercel, and redeploy.</>}
          </li>
        </ol>
        {status ? (
          <Button type="button" onClick={setup} aria-disabled={busy || undefined}>
            {busy ? "Working…" : status.endpoint ? "Show the webhook signing secret" : "Set up webhook"}
          </Button>
        ) : null}
        {error && !keyMissing ? <p role="alert" className={alertClass}>{error}</p> : null}
        {secret ? (
          <div className="rounded-lg border-2 border-amber-700 bg-amber-50 p-4 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50">
            <p className="font-semibold">Signing secret (keep it private)</p>
            <label htmlFor="dodo-secret" className="mt-2 block text-sm">DODO_PAYMENTS_WEBHOOK_KEY</label>
            <input id="dodo-secret" readOnly value={secret} onFocus={(e) => e.currentTarget.select()} className="mt-1 min-h-[44px] w-full rounded-lg border-2 border-slate-500 bg-white px-3 py-2 font-mono text-sm text-slate-950 dark:border-slate-400 dark:bg-slate-950 dark:text-white" />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={copy}>Copy secret</Button>
              <p role="status" className="text-sm">{copied}</p>
            </div>
          </div>
        ) : null}
      </section>
      {status ? <AdminDodoProducts /> : null}
    </div>
  )
}
