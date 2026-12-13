"use client"

import { useEffect, useId, useRef, useState } from "react"
import { toast } from "sonner"
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

interface Licence {
  id: string
  courseSlug: string
  licenceType: string
  seats: number
  seatsUsed: number
  ownerEmail: string
  source: string
  note: string | null
  billingOrderId: string | null
  revokedAt: string | null
  revokedReason?: string | null
  createdAt: string
}

type StatusFilter = "all" | "active" | "revoked"
type LicenceFilters = { q: string; course: string; status: StatusFilter }

const PAGE_SIZE = 50
/** The server asks for the same. */
const REVOKE_REASON_MIN_LENGTH = 8
const NO_FILTERS: LicenceFilters = { q: "", course: "all", status: "all" }

const field = "mt-1 w-full min-h-[44px] rounded-lg border-2 border-slate-400 bg-white px-3 py-2 text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
const secondaryText = "text-slate-600 dark:text-slate-300"

export function AdminCoursesClient() {
  const id = useId()
  const [courses, setCourses] = useState<Array<{ slug: string; title: string }>>([])
  const [form, setForm] = useState({ courseSlug: "cpacc-crash-course", email: "", licenceType: "individual", seats: "10", note: "" })
  const [msg, setMsg] = useState("")
  const [err, setErr] = useState("")
  const [granting, setGranting] = useState(false)

  // What is in the search form, and what was applied. The table follows the applied search.
  const [draft, setDraft] = useState<LicenceFilters>(NO_FILTERS)
  const [filters, setFilters] = useState<LicenceFilters>(NO_FILTERS)
  const [page, setPage] = useState(0)
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState<{ key: string; licences: Licence[]; total: number; error: string | null } | null>(null)

  const [revokeOpen, setRevokeOpen] = useState(false)
  const [revokeTarget, setRevokeTarget] = useState<Licence | null>(null)
  const [revokeReason, setRevokeReason] = useState("")
  const [revokeError, setRevokeError] = useState<string | null>(null)
  const [revoking, setRevoking] = useState(false)
  // Set when the dialog closes because the licence was revoked. Its Revoke button is gone by then,
  // so focus goes to the message that says what happened.
  const revokedRef = useRef(false)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const reasonRef = useRef<HTMLTextAreaElement>(null)

  const requestKey = JSON.stringify([filters, page, reloadCount])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE) })
        if (filters.q) params.set("q", filters.q)
        if (filters.course !== "all") params.set("course", filters.course)
        if (filters.status !== "all") params.set("status", filters.status)

        const res = await fetch(`/api/admin/courses?${params}`, { cache: "no-store", signal: controller.signal })
        const data = (await res.json().catch(() => ({}))) as {
          licences?: Licence[]
          total?: number
          courses?: Array<{ slug: string; title: string }>
          error?: string
        }
        if (!res.ok || !Array.isArray(data.licences)) throw new Error(data.error || "The licences could not be loaded.")

        if (Array.isArray(data.courses)) setCourses(data.courses)
        setResult({ key: requestKey, licences: data.licences, total: Number(data.total) || 0, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : "The licences could not be loaded."
        setResult((previous) => ({ key: requestKey, licences: previous?.licences ?? [], total: previous?.total ?? 0, error: message }))
      }
    }

    void load()
    return () => controller.abort()
  }, [filters, page, requestKey])

  const loading = result?.key !== requestKey
  const licences = result?.licences ?? []
  const total = result?.total ?? 0
  const loadError = loading ? null : (result?.error ?? null)
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const first = total === 0 ? 0 : page * PAGE_SIZE + 1
  const last = Math.min((page + 1) * PAGE_SIZE, total)

  const courseTitle = (slug: string) => courses.find((course) => course.slug === slug)?.title ?? slug
  const searched = Boolean(filters.q) || filters.course !== "all" || filters.status !== "all"
  const searchSummary = [
    filters.q ? `email containing “${filters.q}”` : null,
    filters.course !== "all" ? courseTitle(filters.course) : null,
    filters.status !== "all" ? `${filters.status} only` : null,
  ]
    .filter(Boolean)
    .join(", ")

  const reload = () => setReloadCount((count) => count + 1)

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault()
    const next = { ...draft, q: draft.q.trim() }
    if (JSON.stringify(next) === JSON.stringify(filters) && page === 0) reload()
    else {
      setFilters(next)
      setPage(0)
    }
  }

  const clearSearch = () => {
    setDraft(NO_FILTERS)
    setFilters(NO_FILTERS)
    setPage(0)
  }

  const goToPage = (next: number) => {
    if (loading || next < 0 || next >= pageCount || next === page) return
    setPage(next)
  }

  async function grant(e: React.FormEvent) {
    e.preventDefault()
    if (granting) return
    setMsg("")
    setErr("")
    setGranting(true)
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "grant", ...form, seats: Number(form.seats) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const message = data.error || "The licence could not be granted."
        setErr(message)
        toast.error("Licence not granted", { description: message })
        return
      }
      const message = `Access to ${courseTitle(form.courseSlug)} granted to ${form.email}.${data.matchedUser ? "" : " There is no account with that email yet: access starts when they sign up with it."}`
      setMsg(message)
      toast.success("Licence granted", { description: message })
      setForm((f) => ({ ...f, email: "", note: "" }))
      reload()
    } catch {
      const message = "The request did not finish. Check the list before granting again, so the licence is not granted twice."
      setErr(message)
      toast.error("No answer from the server", { description: message })
    } finally {
      setGranting(false)
    }
  }

  const openRevoke = (licence: Licence) => {
    setRevokeTarget(licence)
    setRevokeReason("")
    setRevokeError(null)
    setRevokeOpen(true)
  }

  async function confirmRevoke(event: React.FormEvent) {
    event.preventDefault()
    if (!revokeTarget || revoking) return

    const reason = revokeReason.trim()
    if (reason.length < REVOKE_REASON_MIN_LENGTH) {
      setRevokeError(`Give a reason of at least ${REVOKE_REASON_MIN_LENGTH} characters.`)
      reasonRef.current?.focus()
      return
    }

    const licence = revokeTarget
    setRevoking(true)
    setRevokeError(null)
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke", licenceId: licence.id, reason }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const message = data.error || "The licence could not be revoked."
        setRevokeError(message)
        toast.error("Licence not revoked", { description: message })
        // Already revoked elsewhere: show the list as it is now.
        if (res.status === 409) reload()
        return
      }

      const message = `${licence.ownerEmail}'s ${licence.licenceType} licence for ${courseTitle(licence.courseSlug)} is revoked.`
      setErr("")
      setMsg(message)
      toast.success("Licence revoked", { description: message })
      revokedRef.current = true
      setRevokeOpen(false)
      reload()
    } catch {
      const message = "The request did not finish, so it is not known whether the licence was revoked. Check the list before trying again."
      setRevokeError(message)
      toast.error("No answer from the server", { description: message })
    } finally {
      setRevoking(false)
    }
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Course licences</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Purchases create licences automatically. Use this form for invoiced sales, refunds handled outside the checkout, or complimentary access.</p>
      </div>
      <p ref={messageRef} tabIndex={-1} role="status" className="font-medium text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-emerald-300">{msg}</p>
      {err ? <p role="alert" className="font-medium text-red-800 dark:text-red-300">{err}</p> : null}

      <form onSubmit={grant} className="grid gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-5 md:grid-cols-2">
        <h2 className="md:col-span-2 text-lg font-semibold text-slate-900 dark:text-white">Grant access</h2>
        <label className="font-medium text-slate-900 dark:text-white">Course
          <select className={field} value={form.courseSlug} onChange={(e) => setForm({ ...form, courseSlug: e.target.value })}>
            {courses.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
          </select>
        </label>
        <label className="font-medium text-slate-900 dark:text-white">Email
          <input className={field} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="font-medium text-slate-900 dark:text-white">Licence
          <select className={field} value={form.licenceType} onChange={(e) => setForm({ ...form, licenceType: e.target.value })}>
            <option value="individual">Individual (1 seat)</option>
            <option value="team">Team</option>
          </select>
        </label>
        {form.licenceType === "team" ? (
          <label className="font-medium text-slate-900 dark:text-white">Seats
            <input className={field} type="number" min={2} max={100} value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} />
          </label>
        ) : <div />}
        <label className="md:col-span-2 font-medium text-slate-900 dark:text-white">Note (required, for example the invoice number)
          <input className={field} required value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </label>
        <div className="md:col-span-2">
          <button type="submit" aria-disabled={granting || undefined} className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
            {granting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {granting ? "Granting" : "Grant access"}
          </button>
        </div>
      </form>

      <section aria-labelledby={`${id}-search-h`} className="space-y-4 rounded-xl border border-slate-200 p-5 dark:border-slate-800">
        <h2 id={`${id}-search-h`} className="text-lg font-semibold text-slate-900 dark:text-white">Find licences</h2>
        <form role="search" onSubmit={applySearch} className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] md:items-end">
          <label className="font-medium text-slate-900 dark:text-white">
            Email (owner or seat holder)
            <input className={field} type="search" autoComplete="off" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
          </label>
          <label className="font-medium text-slate-900 dark:text-white">
            Course
            <select className={field} value={draft.course} onChange={(e) => setDraft({ ...draft, course: e.target.value })}>
              <option value="all">All courses</option>
              {courses.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
            </select>
          </label>
          <label className="font-medium text-slate-900 dark:text-white">
            Status
            <select className={field} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as StatusFilter })}>
              <option value="all">Active and revoked</option>
              <option value="active">Active</option>
              <option value="revoked">Revoked</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="min-h-[44px] rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">Search</button>
            {searched ? (
              <button type="button" onClick={clearSearch} className="min-h-[44px] rounded-lg border-2 border-slate-400 px-4 py-2 font-semibold text-slate-900 hover:bg-slate-50 dark:border-slate-600 dark:text-white dark:hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Clear</button>
            ) : null}
          </div>
        </form>
      </section>

      {loadError ? (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          <p><strong>The licences could not be loaded.</strong> {loadError}</p>
          <Button type="button" variant="outline" size="sm" onClick={reload}>Try again</Button>
        </div>
      ) : null}

      <div className="space-y-3">
        <div role="region" aria-labelledby={`${id}-cap`} tabIndex={0} className="relative overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
          <table className="w-full min-w-[880px] text-left text-sm" aria-busy={loading}>
            <caption id={`${id}-cap`} className="p-3 text-left font-semibold text-slate-900 dark:text-white">
              Licences{searchSummary ? `: ${searchSummary}` : ""} ({total.toLocaleString()})
            </caption>
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white">
              <tr>
                {["Owner", "Course", "Licence", "Seats used", "Source", "Created", "Status", "Action"].map((h) => <th key={h} scope="col" className="p-3">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {licences.length === 0 ? (
                <tr>
                  <td colSpan={8} className={cn("p-6 text-center", secondaryText)}>
                    {loading ? "Loading licences" : loadError ? "The licences are not available." : searched ? "No licences match the search." : "No licences yet."}
                  </td>
                </tr>
              ) : (
                licences.map((l) => (
                  <tr key={l.id}>
                    <th scope="row" className="p-3 font-medium text-slate-900 dark:text-white break-all">{l.ownerEmail}</th>
                    <td className="p-3">{courseTitle(l.courseSlug)}</td>
                    <td className="p-3 capitalize">{l.licenceType}</td>
                    <td className="p-3">{l.seatsUsed} of {l.seats}</td>
                    <td className="p-3 [overflow-wrap:anywhere]">{l.source}{l.note ? `: ${l.note}` : ""}</td>
                    <td className="p-3 whitespace-nowrap">{new Date(l.createdAt).toISOString().slice(0, 10)}</td>
                    <td className="p-3">
                      {l.revokedAt ? (
                        <>
                          Revoked {new Date(l.revokedAt).toISOString().slice(0, 10)}
                          {l.revokedReason ? <span className={cn("block text-xs [overflow-wrap:anywhere]", secondaryText)}>{l.revokedReason}</span> : null}
                        </>
                      ) : "Active"}
                    </td>
                    <td className="p-3">
                      {!l.revokedAt ? (
                        <button type="button" onClick={() => openRevoke(l)} aria-label={`Revoke ${l.ownerEmail}'s licence for ${courseTitle(l.courseSlug)}`} className="min-h-[44px] rounded-lg border-2 border-slate-400 px-3 py-1.5 font-semibold text-slate-900 hover:bg-slate-50 dark:border-slate-600 dark:text-white dark:hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Revoke</button>
                      ) : <span className={secondaryText}>None</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Announces each load: the first, every page change and every search. */}
          <p role="status" className={cn("flex items-center gap-2 text-sm", secondaryText)}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {loading
              ? "Loading licences"
              : total === 0
                ? searched ? "No licences match the search" : "No licences"
                : `Showing ${first.toLocaleString()} to ${last.toLocaleString()} of ${total.toLocaleString()} licences${searchSummary ? `, ${searchSummary}` : ""}`}
          </p>
          {pageCount > 1 ? (
            // aria-disabled, not disabled: the button that was just pressed keeps focus at either end.
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-disabled={page === 0 || undefined} onClick={() => goToPage(page - 1)}>
                <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                Newer
              </Button>
              <span className="text-sm text-slate-700 dark:text-slate-300">Page {page + 1} of {pageCount}</span>
              <Button type="button" variant="outline" size="sm" className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-disabled={page >= pageCount - 1 || undefined} onClick={() => goToPage(page + 1)}>
                Older
                <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <Dialog
        open={revokeOpen}
        onOpenChange={(open) => {
          if (!open && !revoking) setRevokeOpen(false)
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            // After a revoke the Revoke button has gone from the table, so focus goes to the message instead.
            if (revokedRef.current) {
              event.preventDefault()
              revokedRef.current = false
              messageRef.current?.focus()
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="break-words pr-6">
              Revoke {revokeTarget?.ownerEmail ?? "this person"}&apos;s licence for {revokeTarget ? courseTitle(revokeTarget.courseSlug) : "this course"}?
            </DialogTitle>
            <DialogDescription>
              {revokeTarget
                ? `${revokeTarget.ownerEmail}${revokeTarget.licenceType === "team" ? ` and the ${revokeTarget.seatsUsed.toLocaleString()} ${revokeTarget.seatsUsed === 1 ? "person" : "people"} holding a seat on this ${revokeTarget.seats}-seat team licence` : ""} will lose access to ${courseTitle(revokeTarget.courseSlug)} straight away, unless they have another active licence for it. Progress, notes and any certificate already issued are kept. The licence stays on record as revoked, with your reason. Revoking does not refund a payment.`
                : null}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={confirmRevoke} noValidate className="space-y-4">
            <label htmlFor={`${id}-revoke-reason`} className="block font-medium text-slate-900 dark:text-white">
              Reason (required, at least {REVOKE_REASON_MIN_LENGTH} characters)
            </label>
            <textarea
              ref={reasonRef}
              id={`${id}-revoke-reason`}
              className={cn(field, "mt-0 min-h-[88px]")}
              value={revokeReason}
              maxLength={500}
              onChange={(e) => setRevokeReason(e.target.value)}
              aria-invalid={revokeError ? true : undefined}
              aria-describedby={revokeError ? `${id}-revoke-error` : undefined}
            />
            {/* Always in the page, so an error added later is announced. */}
            <div role="alert">
              {revokeError ? <p id={`${id}-revoke-error`} className="text-sm font-medium text-red-800 dark:text-red-300">{revokeError}</p> : null}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRevokeOpen(false)} disabled={revoking}>
                Cancel
              </Button>
              <Button type="submit" aria-disabled={revoking || undefined} className="bg-red-700 text-white hover:bg-red-800">
                {revoking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {revoking ? "Revoking" : "Revoke licence"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
