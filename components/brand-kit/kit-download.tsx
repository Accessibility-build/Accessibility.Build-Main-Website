"use client"

import { useState, type FormEvent } from "react"
import { Download, Loader2 } from "lucide-react"
import { SteadyButton } from "@/components/courses/steady-button"
import { parseKitInput, type BrandKitInput } from "@/lib/brand-kit/input"
import { draftOf, focusKitError, KitFields, type KitError } from "./kit-fields"

/** One bought kit: its colors, and a button that saves them, makes the files and downloads them. */
export function KitDownload({ id, input }: { id: string; input: BrandKitInput | null }) {
  const [draft, setDraft] = useState(() => draftOf(input && { ...input, colors: input.colors.map((c) => ({ ...c, hex: c.hex.toUpperCase() })) }))
  const [error, setError] = useState<KitError | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const [problem, setProblem] = useState("")

  async function make(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setProblem("")
    setStatus("")
    const parsed = parseKitInput(draft)
    if (!parsed.ok) {
      setError(parsed)
      focusKitError(id, parsed)
      return
    }
    setBusy(true)
    setStatus("Making your files. This takes a few seconds.")
    try {
      const res = await fetch(`/api/brand-kit/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.input) })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "We could not make your files. Please try again in a minute.")
      const url = URL.createObjectURL(await res.blob())
      const link = document.createElement("a")
      link.href = url
      link.download = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "color-kit.zip"
      document.body.append(link)
      link.click()
      link.remove()
      // Safari still reads the address for a moment after the click.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus(`Downloaded ${link.download}. Open “Read me first” inside it to begin.`)
    } catch (e) {
      setStatus("")
      setProblem(e instanceof TypeError ? "We could not reach the server. Check your connection and try again." : e instanceof Error ? e.message : "We could not make your files. Please try again in a minute.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={make} noValidate>
      <KitFields prefix={id} draft={draft} error={error} onChange={(d) => { setDraft(d); setError(null) }} />
      <SteadyButton
        type="submit"
        off={busy}
        className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-blue-700 px-6 font-semibold text-white hover:bg-blue-800 aria-disabled:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        {busy ? "Making your files" : "Save and download"}
      </SteadyButton>
      <p role="status" className="mt-3 text-slate-700 dark:text-slate-300">{status}</p>
      {problem ? <p role="alert" className="mt-3 font-medium text-red-800 dark:text-red-300">{problem}</p> : null}
    </form>
  )
}
