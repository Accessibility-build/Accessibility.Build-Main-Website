"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { ClipboardList, X } from "lucide-react"
import { ProjectBriefBuilder } from "@/components/contact/project-brief-builder"
import { QuickContactForm } from "@/components/contact/quick-contact-form"
import {
  describeEnquiry,
  emptyEnquiryNames,
  isProjectEnquiry,
  needsFiles,
  readEnquiryContext,
  sendFilesHint,
  type EnquiryContext,
  type EnquiryNames,
} from "@/components/contact/enquiry-context"

type ContactFormProps = {
  /**
   * Package and PDF page-band names by slug, looked up on the server so the
   * pricing data stays out of the browser bundle.
   */
  names?: EnquiryNames
}

// The query string is read in the browser, not by the page. Reading
// `searchParams` in app/contact/page.tsx made the whole route render on every
// request; this way the page is static and the selection appears on hydration.
const subscribeToLocation = (onChange: () => void) => {
  window.addEventListener("popstate", onChange)
  return () => window.removeEventListener("popstate", onChange)
}
const readSearch = () => window.location.search
const readServerSearch = () => ""

const noSelection: EnquiryContext = {}

/**
 * The quick message is the default and only visible path. The detailed project
 * brief is still here, but opt-in.
 *
 * It used to be one of two tabs, which forced a choice before anyone could type
 * a single character, and the "quick" tab was itself eight fields deep. Field
 * count is the strongest lever on form conversion, so the default path is now
 * three required fields and the fourteen-field brief opens only when someone
 * actually wants to scope a project.
 *
 * The brief is a SIBLING of the quick form, never a child: both render their own
 * <form>, and nested forms are invalid HTML (the inner one is dropped by the
 * parser, so the brief would silently stop submitting).
 */
export function ContactForm({ names = emptyEnquiryNames }: ContactFormProps) {
  const search = useSyncExternalStore(subscribeToLocation, readSearch, readServerSearch)
  // What the link carried: /contact?service=audit&package=product-audit,
  // &band=structured-page from PDF remediation, ?plan=enterprise from pricing.
  const linked = useMemo(() => readEnquiryContext(search, names), [search, names])
  const linkedAbout = useMemo(() => describeEnquiry(linked, names), [linked, names])

  // The sender can drop a selection that is not what they meant. That must not
  // remount the forms (it would wipe what they have typed), so it is a flag
  // here and the forms simply stop receiving the selection.
  const [dismissed, setDismissed] = useState(false)
  const context = dismissed ? noSelection : linked
  const about = dismissed ? null : linkedAbout
  // Removing the selection unmounts the button that had focus, so focus moves
  // to the line that confirms what happened instead of dropping to <body>.
  const removedRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (dismissed) removedRef.current?.focus()
  }, [dismissed])

  // Both forms take their starting values (topic, service type) from the
  // selection. On a statically rendered page that is only known after
  // hydration, so the key changes once, before anyone has typed.
  const selectionKey = `${linked.service ?? ""}|${linked.package ?? ""}|${linked.band ?? ""}|${linked.plan ?? ""}|${linked.topic ?? ""}`

  // Arriving from a service page is a strong signal that the person came to
  // scope work, so open the brief for them.
  const briefOpenByDefault = isProjectEnquiry(linked)

  return (
    <div className="space-y-8">
      {about && (
        <div className="flex items-start justify-between gap-3 border-l-4 border-teal-800 bg-teal-50 px-4 py-3 dark:border-teal-300 dark:bg-teal-950/40">
          <div className="min-w-0 text-sm leading-6 text-slate-900 dark:text-slate-100">
            <p>
              <span className="font-semibold">About:</span> {about}
            </p>
            <p className="text-slate-700 dark:text-slate-300">
              This is sent with your message, so there is no need to repeat it.
              {needsFiles(context) ? ` ${sendFilesHint}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-slate-900 underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Remove<span className="sr-only"> this selection: {about}</span>
          </button>
        </div>
      )}

      {dismissed && linkedAbout && (
        <p
          ref={removedRef}
          tabIndex={-1}
          className="rounded-md text-sm text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Selection removed. Your message will be sent without it.
        </p>
      )}

      <QuickContactForm key={`quick-${selectionKey}`} context={context} about={about} />

      <details
        key={`brief-${selectionKey}`}
        open={briefOpenByDefault}
        className="group rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <summary className="cursor-pointer list-none rounded-xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          <span className="flex items-start gap-3">
            <ClipboardList
              className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-300"
              aria-hidden="true"
            />
            <span>
              <span className="block font-semibold text-slate-950 dark:text-white">
                Planning a full accessibility project?
                <span aria-hidden="true" className="ml-2 inline-block text-muted-foreground transition-transform group-open:rotate-90">
                  &#9656;
                </span>
              </span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                Open the detailed brief to share scope, standard, timeline, and procurement
                requirements up front. Useful for a quote, but never required to reach me.
              </span>
            </span>
          </span>
        </summary>
        <div className="border-t border-slate-200 p-5 dark:border-slate-800 sm:p-6">
          <ProjectBriefBuilder context={context} about={about} />
        </div>
      </details>
    </div>
  )
}
