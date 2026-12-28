"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { CourseStudyProgress, StudyChange } from "@/lib/courses/progress-contract"

type Edit = StudyChange extends infer T ? T extends StudyChange ? Omit<T, "baseRevision"> : never : never
type Pending = { change: StudyChange; requestId: string }
type Recovery = { version: 2; savedAt: string; changes: Pending[]; active: Pending | null }
type Status = "saved" | "saving" | "error" | "conflict"
const revisionKey = (c: Edit) => c.kind === "check" ? `check:${c.questionId}` : c.kind === "note" || c.kind === "activity" || c.kind === "bookmark" ? `${c.kind}:${c.key}` : c.kind
const newId = () => globalThis.crypto?.randomUUID?.() ?? `study-${Date.now()}-${Math.random().toString(36).slice(2)}`

function apply(study: CourseStudyProgress, c: Edit): CourseStudyProgress {
  if (c.kind === "check") return study
  if (c.kind === "note") return { ...study, notes: { ...study.notes, [c.key]: c.text } }
  if (c.kind === "activity") return { ...study, activities: { ...study.activities, [c.key]: c.value } }
  if (c.kind === "settings") return { ...study, settings: c.value }
  if (c.kind === "location") return { ...study, lastLocation: { chapterKey: c.chapterKey, ...(c.anchor ? { anchor: c.anchor } : {}), updatedAt: new Date().toISOString() } }
  const bookmarks = new Set(study.bookmarks ?? [])
  if (c.bookmarked) bookmarks.add(c.key); else bookmarks.delete(c.key)
  return { ...study, bookmarks: [...bookmarks] }
}

function validPending(value: unknown): value is Pending {
  if (!value || typeof value !== "object") return false
  const item = value as Pending
  if (typeof item.requestId !== "string" || item.requestId.length > 100 || !item.change || typeof item.change !== "object") return false
  const c = item.change
  if (!["note", "activity", "bookmark", "settings", "location", "check"].includes(c.kind)) return false
  if ("key" in c && (typeof c.key !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(c.key))) return false
  if ("baseRevision" in c && (!Number.isSafeInteger(c.baseRevision) || c.baseRevision < 0)) return false
  if (c.kind === "note") return typeof c.text === "string" && c.text.length <= 12000
  if (c.kind === "bookmark") return typeof c.bookmarked === "boolean"
  if (c.kind === "location") return typeof c.chapterKey === "string"
  if (c.kind === "check") return typeof c.questionId === "string" && Number.isInteger(c.answer) && c.answer >= 0 && c.answer <= 3 && ["low", "medium", "high"].includes(c.confidence) && Number.isSafeInteger(c.baseRevision) && c.baseRevision >= 0
  return Boolean(c.value && typeof c.value === "object")
}

/** The item as saved in a study record, as an edit; null when the record has none. */
function savedItem(itemKey: string, study: CourseStudyProgress): Edit | null {
  const [kind, ...rest] = itemKey.split(":")
  const key = rest.join(":")
  if (kind === "note") return { kind, key, text: study.notes?.[key] ?? "" }
  if (kind === "bookmark") return { kind, key, bookmarked: study.bookmarks?.includes(key) ?? false }
  const value = kind === "activity" ? study.activities?.[key] : undefined
  if (kind === "activity" && value) return { kind, key, value }
  return kind === "settings" && study.settings ? { kind, value: study.settings } : null
}

/** Equal content. The database returns object keys in its own order, so text cannot be compared. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((key) => same(left[key], right[key]))
}

/** Nothing to ask about: only the reader's place, or a save that landed although its answer never came back. */
function settled(change: StudyChange, study: CourseStudyProgress) {
  if (change.kind === "location") return true
  if (change.kind === "check") return false
  const edit: Partial<StudyChange> & { baseRevision?: number } = { ...change }
  delete edit.baseRevision
  return same(savedItem(revisionKey(change), study), edit)
}

type View = { setStatus: (status: Status) => void; setMessage: (message: string | ((shown: string) => string)) => void }

/**
 * What this page knows about one person's work in one course. It outlives the lesson on screen: moving on
 * keeps sending what the last lesson had not finished, and Back, which shows a lesson as it was first
 * loaded, still shows the newest version of what was written in it.
 */
interface Session {
  userId: string
  slug: string
  prefix: string
  key: string
  revisions: Record<string, number>
  /** The newest known version of each item touched on this page. */
  edits: Map<string, Edit>
  pending: Map<string, Pending>
  /** Immutable until acknowledged. Later edits live separately in pending. */
  active: Pending | null
  running: Promise<void> | null
  blocked: boolean
  /** Someone else signed in on this page: nothing more may be sent for this person. */
  stopped: boolean
  recovery: Recovery | null
  source: { key: string; raw: string } | null
  remote: CourseStudyProgress | null
  /** The status of the last answer from the server; 0 when none came. */
  refused: number
  timer: ReturnType<typeof setTimeout> | null
  storageAvailable: boolean
  view: View | null
}
const sessions = new Map<string, Session>()
const identityOf = (userId: string, slug: string) => `${encodeURIComponent(userId)}:${encodeURIComponent(slug)}`
const waiting = (s: Session) => [...(s.active ? [s.active] : []), ...s.pending.values()]
const isWaiting = (s: Session, itemKey: string) => s.pending.has(itemKey) || (s.active !== null && revisionKey(s.active.change) === itemKey)

function openSession(userId: string, slug: string, base: CourseStudyProgress): Session {
  const identity = identityOf(userId, slug)
  for (const [key, other] of sessions) {
    if (other.userId === userId) continue
    other.stopped = true
    if (other.timer) clearTimeout(other.timer)
    sessions.delete(key)
  }
  let s = sessions.get(identity)
  if (!s) {
    // Each page load keeps its recovery copy under a key of its own. A duplicated tab gets a copy of sessionStorage, so a
    // key kept there would be shared, and one tab would delete the other's copy. What an earlier load left is found by prefix.
    const prefix = `course-study-v2:${identity}:`
    s = { userId, slug, prefix, key: `${prefix}${newId()}`, revisions: {}, edits: new Map(), pending: new Map(), active: null, running: null, blocked: false, stopped: false, recovery: null, source: null, remote: null, refused: 0, timer: null, storageAvailable: true, view: null }
    sessions.set(identity, s)
  }
  for (const [itemKey, revision] of Object.entries(base.revisions ?? {})) {
    if (revision <= (s.revisions[itemKey] ?? 0) || isWaiting(s, itemKey)) continue
    s.revisions[itemKey] = revision
    const newer = savedItem(itemKey, base)
    if (newer) s.edits.set(itemKey, newer); else s.edits.delete(itemKey)
  }
  if (!s.recovery && !waiting(s).length) findRecovery(s, base)
  return s
}

/** A lesson as loaded, with every item this page knows a newer version of. */
function newest(base: CourseStudyProgress, s: Session | undefined) {
  if (!s) return base
  return [...s.edits].reduce((study, [itemKey, edit]) => isWaiting(s, itemKey) || (s.revisions[itemKey] ?? 0) > (base.revisions?.[itemKey] ?? 0) ? apply(study, edit) : study, base)
}

/**
 * Work an earlier visit on this device could not save. It is offered, never applied without asking. An answer to a
 * lesson question is not: it cannot differ from another version, and the server ignores one it already has, so it is sent again.
 */
function findRecovery(s: Session, base: CourseStudyProgress) {
  try {
    const candidates: Array<{ key: string; raw: string; value: Recovery }> = []
    const finished: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const candidateKey = localStorage.key(i)
      if (!candidateKey?.startsWith(s.prefix)) continue
      const raw = localStorage.getItem(candidateKey)
      if (!raw || raw.length > 2 * 1024 * 1024) continue
      try {
        const value = JSON.parse(raw) as Recovery
        if (value.version !== 2 || !Number.isFinite(Date.parse(value.savedAt)) || !Array.isArray(value.changes) || value.changes.length > 200 || !value.changes.every(validPending) || (value.active !== null && !validPending(value.active)) || (!value.active && !value.changes.length)) continue
        const changes = value.changes.filter((item) => !settled(item.change, base))
        // A later edit of the same item is built on the one being sent, so the two stay together.
        const active = value.active && (!settled(value.active.change, base) || changes.some((item) => revisionKey(item.change) === revisionKey(value.active!.change))) ? value.active : null
        if (active || changes.length) candidates.push({ key: candidateKey, raw, value: { ...value, active, changes } })
        else finished.push(candidateKey)
      } catch { /* Ignore invalid storage. The server also validates every restored edit. */ }
    }
    for (const candidateKey of finished) localStorage.removeItem(candidateKey)
    candidates.sort((a, b) => Date.parse(b.value.savedAt) - Date.parse(a.value.savedAt))
    const answersOnly = ({ active, changes }: Recovery) => [...(active ? [active] : []), ...changes].every((item) => item.change.kind === "check")
    const found = candidates.find((c) => !answersOnly(c.value)) ?? candidates[0]
    if (!found) return
    s.source = { key: found.key, raw: found.raw }
    if (!answersOnly(found.value)) { s.recovery = found.value; return }
    s.active = found.value.active
    for (const item of found.value.changes) s.pending.set(revisionKey(item.change), item)
  } catch { s.storageAvailable = false }
}

function removeSource(s: Session) {
  if (!s.source) return
  try {
    if (localStorage.getItem(s.source.key) === s.source.raw) localStorage.removeItem(s.source.key)
  } catch { s.storageAvailable = false }
  s.source = null
}

function persist(s: Session) {
  if (s.recovery || s.stopped) return
  try {
    if (s.active || s.pending.size) {
      const value: Recovery = { version: 2, savedAt: new Date().toISOString(), active: s.active, changes: [...s.pending.values()] }
      localStorage.setItem(s.key, JSON.stringify(value))
    } else localStorage.removeItem(s.key)
    // Whatever was restored is in this page's own copy now, or saved. Left behind, the older copy would be offered again later.
    removeSource(s)
    s.storageAvailable = true
  } catch { s.storageAvailable = false }
}

const placeOnly = (items: Pending[]) => items.every((item) => item.change.kind === "location")
const conflictMessage = "This item was changed in another tab or device. Your local work is kept. Choose which version to use."
/** Retrying helps only once the reason is gone, so a refusal says what the reason is. */
const errorMessage = (s: Session) => s.refused === 401 || s.refused === 403 ? `${s.refused === 401 ? "You are signed out, so your work has not reached your account." : "This account no longer has access to the course, so your work was not saved."} ${s.storageAvailable ? "It is kept on this device." : "This browser cannot keep a copy, so keep this page open and download your work."} ${s.refused === 401 ? "Sign in again in another tab, then retry." : "If that is a mistake, contact us before you retry."}` : s.storageAvailable ? "Your work has not reached your account. It is kept on this device. Retry before switching devices." : "Your work is not saved, and this browser cannot keep a recovery copy. Keep this page open, download your work, and retry."

/** Serial, idempotent per-item writes. One loop runs per session, whichever lesson is on screen. */
function drain(s: Session, final = false): Promise<void> {
  if (s.running) return s.running
  if (s.stopped || s.blocked || s.recovery || (!s.active && !s.pending.size)) return Promise.resolve()
  if (s.timer) { clearTimeout(s.timer); s.timer = null }
  s.running = (async () => {
    // Keeping the reader's place is not their work, so opening a lesson saves it without a message. Failures always show.
    const quiet = placeOnly(waiting(s))
    s.view?.setStatus("saving")
    if (!quiet) s.view?.setMessage("Saving your work…")
    while (!s.stopped && !s.blocked && !s.recovery && (s.active || s.pending.size)) {
      if (!s.active) {
        const [itemKey, item] = s.pending.entries().next().value as [string, Pending]
        s.active = item
        s.pending.delete(itemKey)
      }
      const item = s.active
      const itemKey = revisionKey(item.change)
      persist(s)
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15000)
      s.refused = 0
      try {
        const body = JSON.stringify({ op: "study", change: item.change, requestId: item.requestId })
        const response = await fetch(`/api/courses/${encodeURIComponent(s.slug)}/progress`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body,
          keepalive: final && new TextEncoder().encode(body).byteLength < 60000, signal: controller.signal,
        })
        s.refused = response.status
        const result = await response.json()
        if (s.stopped) return
        if (response.status === 400 && item.change.kind === "check") {
          // A new edition retired the question. The answer has nowhere to go, and it must not hold up the notes behind it.
          s.active = null
          s.pending.delete(itemKey)
          persist(s)
          continue
        }
        if (response.status === 409) {
          const account: CourseStudyProgress = result.progress?.study ?? {}
          if (item.change.kind === "check" || settled(item.change, account)) {
            // The account already says the same, has a later answer to this question, or it is only the reader's place:
            // there are no two versions to choose between, so go on from there.
            s.revisions[itemKey] = account.revisions?.[itemKey] ?? 0
            s.active = null
            const next = s.pending.get(itemKey)
            if (next && "baseRevision" in next.change) next.change.baseRevision = s.revisions[itemKey]
            persist(s)
            continue
          }
          s.remote = account
          s.blocked = true
          s.view?.setStatus("conflict"); s.view?.setMessage(conflictMessage)
          break
        }
        if (!response.ok || !result.ok) throw new Error(result.error || "Save failed")
        const revision = result.progress?.study?.revisions?.[itemKey] ?? result.revision
        if (!Number.isSafeInteger(revision)) throw new Error("Invalid save acknowledgement")
        s.revisions[itemKey] = revision
        s.active = null
        const next = s.pending.get(itemKey)
        // Rebase only this device's next edit, after its preceding write succeeded.
        if (next && "baseRevision" in next.change) next.change.baseRevision = revision
        persist(s)
      } catch {
        if (s.stopped) return
        s.blocked = true
        persist(s)
        s.view?.setStatus("error"); s.view?.setMessage(errorMessage(s))
        break
      } finally { clearTimeout(timeout) }
    }
    if (!s.active && !s.pending.size) { s.view?.setStatus("saved"); s.view?.setMessage((shown) => quiet && !shown ? "" : "Saved to your account.") }
  })().finally(() => { s.running = null })
  return s.running
}

/** One lesson's view of the work being saved, with explicit conflict and device recovery. */
export function useStudyProgress(slug: string, userId: string, initial: CourseStudyProgress = {}) {
  const [study, setStudy] = useState(() => newest(initial, sessions.get(identityOf(userId, slug))))
  const [status, setStatus] = useState<Status>("saved")
  const [message, setMessage] = useState("")
  const [recovery, setRecovery] = useState<Recovery | null>(null)
  const [epoch, setEpoch] = useState(0)
  const initialRef = useRef(initial)
  useEffect(() => { initialRef.current = initial }) // before the effect below, which reads it
  const session = useRef<Session | null>(null)

  const change = useCallback((edit: Edit) => {
    const s = session.current
    if (!s || s.recovery) return
    setStudy((value) => apply(value, edit))
    const itemKey = revisionKey(edit)
    const needsRevision = edit.kind === "note" || edit.kind === "activity" || edit.kind === "settings" || edit.kind === "check"
    const value = structuredClone({ ...edit, ...(needsRevision ? { baseRevision: s.revisions[itemKey] ?? 0 } : {}) }) as StudyChange
    if (edit.kind !== "location" && edit.kind !== "check") s.edits.set(itemKey, edit)
    s.pending.set(itemKey, { change: value, requestId: newId() })
    persist(s)
    if (!s.blocked) { setStatus("saving"); if (edit.kind !== "location") setMessage("Saving your work…") }
    if (s.timer) clearTimeout(s.timer)
    s.timer = setTimeout(() => void drain(s), 650)
  }, [])

  useEffect(() => {
    const s = openSession(userId, slug, initialRef.current)
    session.current = s
    const view: View = { setStatus, setMessage }
    s.view = view
    setStudy(newest(initialRef.current, s)); setRecovery(s.recovery)
    // A save from the last lesson that is still running, or that failed, goes on here.
    const busy = !s.recovery && waiting(s).length > 0
    setStatus(!s.blocked ? (busy ? "saving" : "saved") : s.remote ? "conflict" : "error")
    setMessage(!s.blocked ? (busy && !placeOnly(waiting(s)) ? "Saving your work…" : "") : s.remote ? conflictMessage : errorMessage(s))
    if (busy) void drain(s)
    const flush = () => { persist(s); void drain(s, true) }
    const online = () => { if (s.blocked && !s.remote && !s.recovery) { s.blocked = false; void drain(s) } }
    const warn = (event: BeforeUnloadEvent) => { if (s.active || s.pending.size) { event.preventDefault(); event.returnValue = "" } }
    window.addEventListener("pagehide", flush)
    window.addEventListener("beforeunload", warn)
    window.addEventListener("online", online)
    return () => {
      if (s.view === view) s.view = null
      if (s.timer) { clearTimeout(s.timer); s.timer = null }
      flush()
      window.removeEventListener("pagehide", flush); window.removeEventListener("beforeunload", warn); window.removeEventListener("online", online)
    }
  }, [userId, slug])

  const retry = () => { const s = session.current; if (s && !s.remote && !s.recovery) { s.blocked = false; void drain(s) } }
  const resolve = (keepLocal: boolean) => {
    const s = session.current
    if (!s?.remote || !s.active) return
    const item = s.active
    const itemKey = revisionKey(item.change)
    const server = s.remote
    s.revisions[itemKey] = server.revisions?.[itemKey] ?? 0
    if (keepLocal) {
      const latest = s.pending.get(itemKey) ?? item
      const value = structuredClone(latest.change)
      if ("baseRevision" in value) value.baseRevision = s.revisions[itemKey]
      s.active = { change: value, requestId: newId() }
      s.pending.delete(itemKey)
    } else {
      s.active = null
      s.pending.delete(itemKey)
      const saved = savedItem(itemKey, server)
      if (saved) s.edits.set(itemKey, saved); else s.edits.delete(itemKey)
      setStudy((local) => {
        if (item.change.kind === "note") return { ...local, notes: { ...local.notes, [item.change.key]: server.notes?.[item.change.key] ?? "" } }
        if (item.change.kind === "activity") {
          const activities = { ...local.activities }
          const value = server.activities?.[item.change.key]
          if (value) activities[item.change.key] = value; else delete activities[item.change.key]
          return { ...local, activities }
        }
        if (item.change.kind === "settings") return { ...local, settings: server.settings }
        if (item.change.kind === "bookmark") {
          const bookmarks = new Set(local.bookmarks)
          if (server.bookmarks?.includes(item.change.key)) bookmarks.add(item.change.key); else bookmarks.delete(item.change.key)
          return { ...local, bookmarks: [...bookmarks] }
        }
        if (item.change.kind === "location") return { ...local, lastLocation: server.lastLocation }
        return local
      })
      setEpoch((n) => n + 1)
    }
    s.remote = null; s.blocked = false
    persist(s)
    if (!s.active && !s.pending.size) { setStatus("saved"); setMessage("Using the version saved to your account.") }
    else void drain(s)
  }
  const recover = (restore: boolean) => {
    const s = session.current
    const saved = s?.recovery
    if (!s || !saved) return
    s.recovery = null
    if (restore) {
      s.active = saved.active
      for (const item of saved.changes) s.pending.set(revisionKey(item.change), item)
      for (const item of waiting(s)) {
        const { baseRevision: _base, ...edit } = item.change as StudyChange & { baseRevision?: number }
        if (edit.kind !== "location" && edit.kind !== "check") s.edits.set(revisionKey(item.change), edit as Edit)
      }
      setStudy((local) => waiting(s).reduce((value, item) => apply(value, item.change), local))
      setEpoch((n) => n + 1)
    } else {
      removeSource(s)
      setStatus("saved"); setMessage("Using the version saved to your account.")
    }
    setRecovery(null)
    persist(s)
    if (restore) void drain(s)
  }
  const exportLocal = () => {
    const s = session.current
    if (!s) return null
    const saved = s.recovery ?? { version: 2, savedAt: new Date().toISOString(), active: s.active, changes: [...s.pending.values()] }
    return saved.active || saved.changes.length ? JSON.stringify({ course: slug, ...saved }, null, 2) : null
  }
  const flush = () => session.current ? drain(session.current) : Promise.resolve()
  return { study, status, message, change, retry, resolve, recovery: Boolean(recovery), recover, epoch, exportLocal, flush }
}
