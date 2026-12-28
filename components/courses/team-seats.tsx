"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { SteadyButton } from "./steady-button"

interface Seat {
  id: string
  email: string
  claimed: boolean
  isOwner: boolean
}

export function TeamSeats({ slug, licenceId, seats: initialSeats, limit }: { slug: string; licenceId: string; seats: Seat[]; limit: number }) {
  const router = useRouter()
  const [seats, setSeats] = useState<Seat[]>(initialSeats)
  // The list follows the server's whenever that is read again, so it is right even after an answer that was lost.
  const [fromServer, setFromServer] = useState(initialSeats)
  if (fromServer !== initialSeats) { setFromServer(initialSeats); setSeats(initialSeats) }
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [removeError, setRemoveError] = useState("")
  /** Set when no answer came back: the person may or may not have been added. */
  const [unsure, setUnsure] = useState("")
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  /** Focus goes here when the field it would go to is not on the page: a full licence has no form. */
  const addHeadingRef = useRef<HTMLHeadingElement>(null)
  /** Set while a removal is unconfirmed: if the person is gone from the list after all, so is the button that had focus. */
  const removing = useRef(false)
  useEffect(() => {
    if (!removing.current) return
    removing.current = false
    if (document.activeElement === document.body) addHeadingRef.current?.focus()
  }, [seats])
  const full = seats.length >= limit
  const fid = `seat-email-${licenceId.slice(0, 8)}`
  // The form goes away once every seat is used. If the keyboard was in it, focus moves to the heading above it.
  const wasFull = useRef(full)
  useEffect(() => {
    if (full && !wasFull.current && document.activeElement === document.body) addHeadingRef.current?.focus()
    wasFull.current = full
  }, [full])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setError("")
    setRemoveError("")
    setUnsure("")
    setStatus("")
    if (!email.trim()) {
      setError("Enter an email address.")
      inputRef.current?.focus()
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address, like name@example.com.")
      inputRef.current?.focus()
      return
    }
    setBusy(true)
    const res = await fetch(`/api/courses/${slug}/seats`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ licenceId, email }),
    }).catch(() => null)
    setBusy(false)
    const data = await res?.json().catch(() => null)
    if (!res || (res.ok && !data?.seatId)) {
      setUnsure(`We could not confirm that ${email.trim()} was added. Check the list above before you try again.`)
      router.refresh()
      return
    }
    if (!res.ok) {
      setError(data?.error || "Could not add that person. Try again.")
      inputRef.current?.focus()
      router.refresh()
      return
    }
    setSeats((list) => [...list.filter((x) => x.id !== data.seatId), { id: data.seatId, email: data.email, claimed: false, isOwner: false }])
    setStatus(`${data.email} added. We have emailed them an invitation.`)
    setEmail("")
    if (seats.length + 1 >= limit) addHeadingRef.current?.focus()
    router.refresh()
  }

  async function remove(seat: Seat) {
    if (!window.confirm(`Remove ${seat.email} from this licence? They will lose access to the course.`)) return
    setError("")
    setRemoveError("")
    setUnsure("")
    setStatus("")
    const res = await fetch(`/api/courses/${slug}/seats`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ licenceId, seatId: seat.id }),
    }).catch(() => null)
    if (!res || !res.ok) {
      const data = await res?.json().catch(() => ({}))
      setRemoveError(data?.error || (res ? `Could not remove ${seat.email}. Try again.` : `We could not confirm that ${seat.email} was removed. Check the list above before you try again.`))
      removing.current = true
      router.refresh()
      return
    }
    setSeats((list) => list.filter((x) => x.id !== seat.id))
    setStatus(`${seat.email} removed.`)
    if (inputRef.current) inputRef.current.focus()
    else addHeadingRef.current?.focus()
    router.refresh()
  }

  return (
    <div className="min-w-0 w-full space-y-8 break-words">
      <p role="status" className="text-emerald-800 dark:text-emerald-300 font-medium min-h-[1.5rem]">{status}</p>
      <section aria-labelledby={`${fid}-seats`}>
        <h2 id={`${fid}-seats`} className="text-xl font-semibold text-slate-900 dark:text-white">
          People on this licence ({seats.length} of {limit} seats used)
        </h2>
        <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800" role="list">
          {seats.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="font-medium text-slate-900 dark:text-white break-all">{s.email}</span>
                <span className="block text-sm text-slate-600 dark:text-slate-400">
                  {s.isOwner ? "You (licence owner)" : s.claimed ? "Has signed in" : "Invited, not signed in yet"}
                </span>
              </span>
              {!s.isOwner ? (
                <button
                  type="button"
                  onClick={() => remove(s)}
                  aria-label={`Remove ${s.email}`}
                  className="min-h-[44px] rounded-lg border-2 border-slate-500 px-4 py-2 font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-500 dark:text-slate-200 dark:hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        {removeError ? <p role="alert" className="mt-2 font-medium text-red-800 dark:text-red-300">{removeError}</p> : null}
      </section>

      <section aria-labelledby={`${fid}-add`}>
        <h2 ref={addHeadingRef} tabIndex={-1} id={`${fid}-add`} className="rounded text-xl font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-white">Add a colleague</h2>
        {unsure ? <p role="alert" className="mt-2 font-medium text-red-800 dark:text-red-300">{unsure}</p> : null}
        {full ? (
          <p className="mt-2 text-slate-700 dark:text-slate-300">All {limit} seats are in use. Remove someone to add another person.</p>
        ) : (
          <form onSubmit={add} noValidate className="mt-3 space-y-3">
            <div>
              <label htmlFor={fid} className="block font-semibold text-slate-900 dark:text-white">Their email address</label>
              <p id={`${fid}-hint`} className="text-sm text-slate-600 dark:text-slate-400">They get access when they sign in to Accessibility.build with this email.</p>
              <input
                ref={inputRef}
                id={fid}
                type="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-describedby={error ? `${fid}-hint ${fid}-error` : `${fid}-hint`}
                aria-invalid={error ? true : undefined}
                className="mt-2 w-full max-w-md min-h-[44px] rounded-lg border-2 border-slate-500 bg-white px-3 py-2 text-slate-900 dark:border-slate-500 dark:bg-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
              {error ? <p id={`${fid}-error`} role="alert" className="mt-2 font-medium text-red-800 dark:text-red-300">{error}</p> : null}
            </div>
            <SteadyButton
              type="submit"
              off={busy}
              className="min-h-[44px] rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 aria-disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
            >
              {busy ? "Adding..." : "Add and send invitation"}
            </SteadyButton>
          </form>
        )}
      </section>
    </div>
  )
}
