"use client"

import { useEffect, useId, useState } from "react"
import { AlertTriangle, Loader2, RotateCcw } from "lucide-react"
import { changesHeadline, type AuditChangesReply, type ChangeItem, type RunChanges } from "@/lib/url-audit/compare"
import { cn } from "@/lib/utils"
import { IMPACT_META, plural } from "./meta"

const formatWhen = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
/** Items shown before "Show all". */
const FIRST_ITEMS = 5

const quietButton =
  "inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"

interface CheckAgain {
  onClick: () => void
  /** "5 credits", or null when the run costs nothing. Shown on the button: pressing it can charge. */
  cost: string | null
}

interface AuditChangesProps {
  auditId: string
  load: (auditId: string) => Promise<AuditChangesReply>
  onOpen: (auditId: string) => void
  checkAgain: CheckAgain
}

/**
 * "What changed": a saved audit against the user's previous audit of the same page. Mount it with
 * key={auditId}, so a new report starts from its own loading state.
 */
export function AuditChanges({ auditId, load, onOpen, checkAgain }: AuditChangesProps) {
  const [reply, setReply] = useState<AuditChangesReply | null>(null)

  useEffect(() => {
    let current = true
    load(auditId)
      .catch((): AuditChangesReply => ({ ok: false }))
      .then((result) => {
        if (current) setReply(result)
      })
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one load per audit; `load` is recreated by the parent on every render
  }, [auditId])

  return (
    <section id="audit-changes" aria-labelledby="audit-changes-title" className="scroll-mt-40 border-y border-slate-200 py-6 dark:border-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 flex-1 basis-80">
          <h2 id="audit-changes-title" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">What changed</h2>
          {/* The result arrives after the report, so it is announced when it does. */}
          <div role="status" className="mt-2 text-slate-700 dark:text-slate-300">
            {!reply ? (
              <p className="flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Comparing with your last audit of this page
              </p>
            ) : !reply.ok ? (
              <p className="text-sm">The comparison could not be loaded. The report below is complete; reopen it from History to try again.</p>
            ) : reply.changes ? (
              <p className="text-lg font-medium text-slate-900 dark:text-white">{changesHeadline(reply.changes)}</p>
            ) : (
              <p className="max-w-2xl leading-7">This is your first audit of this page. After your next change, check it again to see what is new and what is no longer found.</p>
            )}
          </div>
        </div>
        <button type="button" onClick={checkAgain.onClick} className={quietButton}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Check again{checkAgain.cost ? <span className="font-normal text-slate-600 dark:text-slate-400">{checkAgain.cost}</span> : null}
        </button>
      </div>
      {reply?.ok && reply.changes && <ChangesDetail changes={reply.changes} onOpen={onOpen} />}
    </section>
  )
}

/** The same section for a comparison that is already loaded, as in a monitored page's report. */
export function KnownChanges({ changes, onOpen }: { changes: RunChanges; onOpen: (auditId: string) => void }) {
  return (
    <section id="audit-changes" aria-labelledby="audit-changes-title" className="scroll-mt-40 border-y border-slate-200 py-6 dark:border-slate-800">
      <h2 id="audit-changes-title" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">What changed</h2>
      <p className="mt-2 text-lg font-medium text-slate-900 dark:text-white">{changesHeadline(changes)}</p>
      <ChangesDetail changes={changes} onOpen={onOpen} />
    </section>
  )
}

function ChangesDetail({ changes, onOpen }: { changes: RunChanges; onOpen: (auditId: string) => void }) {
  const { previous, score, added, gone, same, unchecked, firstChecked, caution, engineNote } = changes
  return (
    <>
      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
        Compared with{" "}
        <button type="button" onClick={() => onOpen(previous.auditId)} className="rounded font-medium text-teal-800 underline underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-300">
          your audit of <time dateTime={previous.at}>{formatWhen(previous.at)}</time>
        </button>
        .{" "}
        {caution
          ? "" // A blocked or replaced page scores well for having nothing on it.
          : previous.score === null
          ? `Score ${score} now. That audit ran fewer checks, so its score and element counts cannot be compared with this one.`
          : score === previous.score
            ? `Score unchanged at ${score}.`
            : `Score ${previous.score} then, ${score} now.`}
      </p>

      {caution && (
        <p className="mt-4 flex max-w-3xl items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
          <AlertTriangle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
          {caution}
        </p>
      )}

      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-3">
        <ChangeList title="New" items={added} empty="Nothing new was found." />
        <ChangeList title="No longer found" items={gone} empty={unchecked.length ? "Nothing we can confirm." : "Nothing dropped off."} />
        <ChangeList title="Still there" items={same} empty="Nothing carried over." />
        {unchecked.length > 0 && <ChangeList title="Couldn’t re-check" items={unchecked} help="Found last time. This audit cannot say whether they are still there." />}
        {firstChecked.length > 0 && <ChangeList title="Checked for the first time" items={firstChecked} help="May not be new: last time this check did not run." />}
      </div>

      <p className="mt-6 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
        Pages vary between loads, so check again before acting on a surprise. &ldquo;No longer found&rdquo; means the same check ran and found nothing; confirm the fix by hand.{engineNote ? ` ${engineNote}` : ""}
      </p>
    </>
  )
}

function ChangeList({ title, items, empty, help }: { title: string; items: ChangeItem[]; empty?: string; help?: string }) {
  const [all, setAll] = useState(false)
  const id = useId()
  const shown = all ? items : items.slice(0, FIRST_ITEMS)
  return (
    <div className="min-w-0">
      <h3 id={`${id}-title`} className="flex items-baseline gap-2 font-semibold text-slate-900 dark:text-white">
        {title}
        <span className="text-sm font-normal tabular-nums text-slate-600 dark:text-slate-400">{items.length}</span>
      </h3>
      {help && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{help}</p>}
      {items.length === 0 ? (
        <p className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">{empty}</p>
      ) : (
        <ul id={`${id}-list`} aria-labelledby={`${id}-title`} className="mt-3 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {shown.map((item) => (
            <li key={item.ruleId} className="py-3 text-sm">
              <p className="break-words font-medium leading-6 text-slate-900 dark:text-white">{item.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", IMPACT_META[item.impact].dot)} aria-hidden="true" />
                  {IMPACT_META[item.impact].label}
                </span>
                {elementsText(item) && <span>{elementsText(item)}</span>}
              </p>
              {item.note && <p className="mt-0.5 text-slate-600 dark:text-slate-400">{item.note}</p>}
            </li>
          ))}
        </ul>
      )}
      {items.length > FIRST_ITEMS && (
        <button type="button" onClick={() => setAll((value) => !value)} aria-expanded={all} aria-controls={`${id}-list`} className="mt-1 inline-flex min-h-10 items-center rounded text-sm font-semibold text-teal-800 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-300">
          {all ? "Show fewer" : `Show all ${items.length}`}
          <span className="sr-only"> in {title}</span>
        </button>
      )}
    </div>
  )
}

function elementsText({ before, after }: ChangeItem): string {
  if (before !== null && after !== null) {
    return before === after ? plural(after, "element") : `${plural(after, "element")}, was ${before.toLocaleString("en")}`
  }
  const known = after ?? before
  return known === null ? "" : plural(known, "element")
}
