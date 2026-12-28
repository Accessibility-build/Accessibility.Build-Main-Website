"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ClipboardPaste } from "lucide-react"
import { Button } from "@/components/ui/button"
import { analysePost } from "@/lib/social-post/analyse"
import { wordListsFrom } from "@/lib/social-post/hashtags"
import type { AnalysisData, LookalikeData, PostInput, PostReport } from "@/lib/social-post/types"
import type { WcagRef } from "@/lib/social-post/wcag-refs"
import { Results } from "./results"

// Social Media Post Accessibility Checker.
//
// Everything runs in the browser: the post is never sent to a server, stored or logged. The rules
// are in lib/social-post (pure functions). Three data files are fetched the first time the
// visitor presses "Check post", so they are not part of the page's first load: the Unicode CLDR
// emoji names, the Unicode names of look-alike letters, and the lists of words, names and places
// used to judge hashtags.

/** One post at a time. LinkedIn's long posts fit; a pasted document does not. */
const MAX_CHARACTERS = 10_000

/** Mathematical Sans-Serif Bold letters, built from code points for the example post. */
const fauxBold = (text: string) =>
  Array.from(text)
    .map((char) => {
      if (/[A-Z]/.test(char)) return String.fromCodePoint(0x1d5d4 + char.charCodeAt(0) - 65)
      if (/[a-z]/.test(char)) return String.fromCodePoint(0x1d5ee + char.charCodeAt(0) - 97)
      return char
    })
    .join("")

const EXAMPLE: PostInput = {
  text: `🎉 ${fauxBold("Big news")}: our new community hub opens on Monday!!\n\n✅ Step-free entrance\n✅ Quiet room\n✅ Free parking\n\nWE CAN NOT WAIT TO SEE YOU ALL THERE 👏👏👏\n\nBook a visit: https://example.org/community/hub/visits/book-a-visit-form?utm_source=social&utm_campaign=opening\n#communityhub #accessibilitymatters #OpenDay`,
  description: "Image of the hub",
  contains: { image: true, video: false, gif: false, link: true },
}

const CONTAINS: { key: keyof PostInput["contains"]; label: string }[] = [
  { key: "image", label: "An image" },
  { key: "video", label: "A video" },
  { key: "gif", label: "A GIF" },
  { key: "link", label: "A link" },
]

let dataPromise: Promise<AnalysisData> | null = null

/** Loads the three data files once per visit. A failed load can be tried again. */
function loadData(): Promise<AnalysisData> {
  dataPromise ??= Promise.all([
    import("@/lib/data/emoji-names.json"),
    import("@/lib/social-post/lookalike-names.json"),
    import("@/lib/social-post/hashtag-words.json"),
  ])
    .then(([emoji, lookalikes, words]) => ({
      emojiNames: emoji.default.names as Record<string, string>,
      lookalikes: lookalikes.default as unknown as LookalikeData,
      words: wordListsFrom(words.default),
    }))
    .catch((error) => {
      dataPromise = null
      throw error
    })
  return dataPromise
}

const fieldClass =
  "mt-2 w-full rounded-md border border-slate-300 bg-white p-3 text-base leading-7 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"

export default function SocialPostChecker({ wcag }: { wcag: Record<string, WcagRef> }) {
  const [text, setText] = useState("")
  const [description, setDescription] = useState("")
  const [contains, setContains] = useState<PostInput["contains"]>({ image: false, video: false, gif: false, link: false })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState("")
  const [report, setReport] = useState<PostReport | null>(null)
  const [runId, setRunId] = useState(0)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const focusResults = useRef(false)
  const id = useId()
  const textId = `${id}-text`
  const descriptionId = `${id}-description`

  // Focus moves to the results heading once it has rendered, after the data has loaded.
  useEffect(() => {
    if (!report || !focusResults.current) return
    focusResults.current = false
    headingRef.current?.focus()
  }, [report, runId])

  const check = async () => {
    if (loading) return
    const hasSomething = text.trim() !== "" || description.trim() !== "" || Object.values(contains).some(Boolean)
    if (!hasSomething) {
      setError("Paste or type the text of your post to check.")
      setStatus("")
      textRef.current?.focus()
      return
    }
    if (Array.from(text).length > MAX_CHARACTERS) {
      setError(`That is longer than ${MAX_CHARACTERS.toLocaleString("en-GB")} characters. Check one post at a time.`)
      setStatus("")
      textRef.current?.focus()
      return
    }
    setError(null)
    setLoading(true)
    setStatus("Loading the emoji names and word lists.")
    try {
      const data = await loadData()
      const next = analysePost({ text, description, contains }, data)
      focusResults.current = true
      setReport(next)
      setRunId((value) => value + 1)
      setStatus("")
    } catch {
      setError("The emoji names and word lists did not load. Check your connection and try again.")
      setStatus("")
    } finally {
      setLoading(false)
    }
  }

  const fillExample = () => {
    setText(EXAMPLE.text)
    setDescription(EXAMPLE.description)
    setContains(EXAMPLE.contains)
    setError(null)
  }

  return (
    // ph-no-capture: if the visitor has allowed analytics, click tracking still records nothing in
    // here, so no part of the pasted post can ride along in an element's text.
    <div className="ph-no-capture">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void check()
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <label htmlFor={textId} className="block text-sm font-semibold text-slate-900 dark:text-white">
          Post text
        </label>
        <textarea
          id={textId}
          ref={textRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={8}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${textId}-error ${textId}-help` : `${textId}-help`}
          className={fieldClass}
        />
        {error && (
          <p id={`${textId}-error`} role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <p id={`${textId}-help`} className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          Paste the post exactly as you will publish it, with its emoji, hashtags and links. Nothing you paste leaves
          your browser.
        </p>

        <label htmlFor={descriptionId} className="mt-6 block text-sm font-semibold text-slate-900 dark:text-white">
          Image description (alt text), if you have written one
        </label>
        <textarea
          id={descriptionId}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          aria-describedby={`${descriptionId}-help`}
          className={fieldClass}
        />
        <p id={`${descriptionId}-help`} className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
          The text you will put in the platform&apos;s alt text or description field. Leave it empty if there is none.
        </p>

        <fieldset className="mt-6">
          <legend className="text-sm font-semibold text-slate-900 dark:text-white">What the post contains</legend>
          <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
            This tool cannot see attachments, so tick what you will add and it will list what to check.
          </p>
          <div className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {CONTAINS.map(({ key, label }) => {
              const inputId = `${id}-contains-${key}`
              return (
                <div key={key} className="flex min-h-[2.75rem] items-center gap-3">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={contains[key]}
                    onChange={() => setContains({ ...contains, [key]: !contains[key] })}
                    className="h-6 w-6 shrink-0 accent-teal-700"
                  />
                  <label htmlFor={inputId} className="py-2 text-base text-slate-800 dark:text-slate-200">
                    {label}
                  </label>
                </div>
              )
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-wrap gap-3">
          {/* aria-disabled, not disabled: a disabled button would drop keyboard focus while the data loads. */}
          <Button type="submit" className="h-11 px-5 text-base aria-disabled:opacity-70" aria-disabled={loading || undefined}>
            {loading ? "Checking" : "Check post"}
          </Button>
          <Button type="button" variant="outline" className="h-11" onClick={fillExample}>
            <ClipboardPaste className="mr-2 h-4 w-4" aria-hidden="true" />
            Use an example
          </Button>
        </div>
      </form>

      {/* Only loading messages go here. The results are not a live region: focus moves to their heading. */}
      <p role="status" aria-live="polite" className="mt-3 min-h-[1.5rem] text-sm text-slate-600 dark:text-slate-400">
        {status}
      </p>

      {report && <Results key={runId} report={report} wcag={wcag} headingRef={headingRef} />}
    </div>
  )
}
