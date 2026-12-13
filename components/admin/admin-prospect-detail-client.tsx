"use client"

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, ShieldAlert, TriangleAlert } from "lucide-react"
import {
  CopyButton,
  FOCUSABLE_HEADING,
  FollowUpDueBadge,
  InboundOpenBadge,
  LINK_FOCUS,
  LiveRegion,
  MUTED_TEXT,
  SELECT_CLASSES,
  STATUS_LABELS,
  StatusBadge,
  TierBadge,
  formatDay,
  isPlainClick,
  markHeadingFocus,
  queueName,
  statusLabel,
  useAnnouncer,
  useHeadingFocus,
  type ProspectRecord,
} from "@/components/admin/prospect-ui"
import {
  ProspectSendPanel,
  type EmailConfig,
  type NextProspect,
  type OutreachFacts,
} from "@/components/admin/prospect-send-panel"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { INBOUND_SOURCE_LABELS, type InboundEnquiry, type PipelineAction } from "@/lib/prospects/pipeline"
import type { ProspectFilters } from "@/lib/prospects/queue"
import { AUDITOR_PATH, isScanId, scanFragment } from "@/lib/tools/auditor-session"
import { cn } from "@/lib/utils"

export type { OutreachFacts } from "@/components/admin/prospect-send-panel"

/** Where this prospect sits in the queue it was opened from, worked out on the server. */
export type QueueNav = {
  filters: ProspectFilters
  inQueue: boolean
  /** "12 of 209", or what to say when the prospect has left the queue. */
  positionLabel: string
  /** The list page that holds this position. */
  listHref: string
  prev: NextProspect | null
  next: NextProspect | null
}

type Result = { tone: "success" | "error"; text: string }
type FocusTarget = "action" | "save"

const RESULT_CLASSES: Record<Result["tone"], string> = {
  success:
    "rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-950 outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-50 dark:focus-visible:ring-teal-300",
  error:
    "rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-950 outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-50 dark:focus-visible:ring-teal-300",
}

/** Buttons keep focus while busy: aria-disabled, never disabled (see prospect-send-panel.tsx). */
const INERT_BUTTON = "aria-disabled:cursor-not-allowed aria-disabled:opacity-60"

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
})

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Not recorded" : `${DATE_TIME_FORMAT.format(date)} UTC`
}

function daysAgo(days: number | null) {
  if (days === null) return ""
  if (days === 0) return "today"
  return days === 1 ? "1 day ago" : `${days} days ago`
}

/** A same-site path, safe to use as a link. */
function isSitePath(value: string | undefined): value is string {
  return typeof value === "string" && /^\/(?!\/)[^\s]*$/.test(value)
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-slate-200 py-3 last:border-b-0 sm:grid sm:grid-cols-3 sm:gap-4 dark:border-slate-800">
      <dt className={cn("text-sm font-medium", MUTED_TEXT)}>{label}</dt>
      <dd className="mt-1 text-sm sm:col-span-2 sm:mt-0">{children}</dd>
    </div>
  )
}

/** One enquiry as a labelled list. Source, service, package, legal deadline and page are always shown. */
function EnquiryDetails({ enquiry }: { enquiry: InboundEnquiry }) {
  const scanHref = enquiry.scanId && isScanId(enquiry.scanId) ? `${AUDITOR_PATH}${scanFragment(enquiry.scanId)}` : null
  return (
    <dl>
      <DetailRow label="Received">{formatDateTime(enquiry.at)}</DetailRow>
      <DetailRow label="Source">
        {INBOUND_SOURCE_LABELS[enquiry.source]}
        {enquiry.askedForContact ? null : (
          <span className={cn("mt-1 block", MUTED_TEXT)}>A signal, not a request to be contacted.</span>
        )}
      </DetailRow>
      {enquiry.name ? <DetailRow label="Name">{enquiry.name}</DetailRow> : null}
      {enquiry.email ? (
        <DetailRow label="Email">
          <span className="break-all">{enquiry.email}</span>
        </DetailRow>
      ) : null}
      {enquiry.organisation ? <DetailRow label="Organisation">{enquiry.organisation}</DetailRow> : null}
      {enquiry.topic ? <DetailRow label="Form or topic">{enquiry.topic}</DetailRow> : null}
      <DetailRow label="Service">{enquiry.service ?? "Not stated"}</DetailRow>
      <DetailRow label="Package">{enquiry.package ?? "Not stated"}</DetailRow>
      <DetailRow label="Legal deadline or demand letter">
        {enquiry.legalDeadline ? (
          <strong className="font-semibold text-red-800 dark:text-red-300">Yes</strong>
        ) : (
          "Not indicated"
        )}
      </DetailRow>
      <DetailRow label="Page">
        {isSitePath(enquiry.pagePath) ? (
          <a
            href={enquiry.pagePath}
            target="_blank"
            rel="noopener noreferrer"
            className={cn("inline-flex items-center gap-1 break-all underline underline-offset-4", LINK_FOCUS)}
          >
            {enquiry.pagePath}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          (enquiry.pagePath ?? "Not recorded")
        )}
      </DetailRow>
      {scanHref ? (
        <DetailRow label="Scan">
          <a
            href={scanHref}
            target="_blank"
            rel="noopener noreferrer"
            className={cn("inline-flex items-center gap-1 underline underline-offset-4", LINK_FOCUS)}
          >
            Open the scan result
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <span className={cn("mt-1 block font-mono text-xs", MUTED_TEXT)}>{enquiry.scanId}</span>
        </DetailRow>
      ) : null}
      {enquiry.summary ? <DetailRow label="Context">{enquiry.summary}</DetailRow> : null}
      {enquiry.message ? (
        <DetailRow label="Their message">
          <blockquote className="whitespace-pre-wrap border-l-4 border-slate-300 pl-3 dark:border-slate-600">
            {enquiry.message}
          </blockquote>
        </DetailRow>
      ) : null}
    </dl>
  )
}

export function AdminProspectDetailClient({
  prospect,
  emailConfig,
  queue,
  outreach,
}: {
  prospect: ProspectRecord
  emailConfig: EmailConfig
  queue: QueueNav | null
  outreach: OutreachFacts
}) {
  const { message, announce } = useAnnouncer()
  const uid = useId()
  const fieldId = (name: string) => `${uid}-${name}`
  const headingRef = useHeadingFocus<HTMLHeadingElement>(prospect.id)

  const [record, setRecord] = useState(prospect)
  const [status, setStatus] = useState(prospect.status)
  const [notes, setNotes] = useState(prospect.notes ?? "")
  const [saved, setSaved] = useState({ status: prospect.status, notes: prospect.notes ?? "" })
  const [saving, setSaving] = useState(false)
  const [saveResult, setSaveResult] = useState<(Result & { reload?: boolean }) | null>(null)
  const [actionBusy, setActionBusy] = useState<PipelineAction | null>(null)
  const [actionResult, setActionResult] = useState<Result | null>(null)

  const actionResultRef = useRef<HTMLParagraphElement>(null)
  const saveResultRef = useRef<HTMLParagraphElement>(null)
  const [focusRequest, setFocusRequest] = useState<{ target: FocusTarget; seq: number } | null>(null)

  useEffect(() => {
    if (!focusRequest) return
    ;(focusRequest.target === "action" ? actionResultRef.current : saveResultRef.current)?.focus()
  }, [focusRequest])

  const requestFocus = (target: FocusTarget) =>
    setFocusRequest((previous) => ({ target, seq: (previous?.seq ?? 0) + 1 }))

  const dirty = status !== saved.status || notes.trim() !== saved.notes.trim()
  const pipeline = record.pipeline
  const enquiryOpen = pipeline.inboundOpen || (record.tier === "inbound" && record.status === "new")

  /** Takes in what the server now holds, keeping any notes typed but not yet saved. */
  const applyRecord = (updated: ProspectRecord) => {
    setRecord(updated)
    setStatus(updated.status)
    setNotes((current) => (current.trim() === saved.notes.trim() ? (updated.notes ?? "") : current))
    setSaved({ status: updated.status, notes: updated.notes ?? "" })
  }

  async function patch(payload: Record<string, unknown>) {
    const response = await fetch(`/api/admin/prospects/${record.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    const data = await response.json().catch(() => null)
    return { response, data }
  }

  async function runAction(action: PipelineAction) {
    if (actionBusy !== null) return
    setActionBusy(action)
    setActionResult(null)
    try {
      const { response, data } = await patch({ action })
      if (!response.ok) {
        setActionResult({ tone: "error", text: data?.error ?? `Nothing was changed (error ${response.status}).` })
      } else {
        if (data?.prospect) applyRecord(data.prospect as ProspectRecord)
        const summary = typeof data?.summary === "string" ? data.summary : "Saved."
        setActionResult({ tone: "success", text: summary })
      }
    } catch {
      setActionResult({ tone: "error", text: "Nothing was changed. Check your connection and try again." })
    } finally {
      setActionBusy(null)
      // The pressed button may be gone (a Replied prospect has no follow-up buttons), so focus goes to the result.
      requestFocus("action")
    }
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    if (!dirty || saving) return

    setSaving(true)
    setSaveResult(null)

    const payload: Record<string, unknown> = {}
    if (status !== saved.status) payload.status = status
    if (notes.trim() !== saved.notes.trim()) {
      payload.notes = notes.trim()
      payload.notesBase = saved.notes
    }

    try {
      const { response, data } = await patch(payload)
      if (!response.ok) {
        setSaveResult({
          tone: "error",
          text: data?.error ?? `Nothing was saved (error ${response.status}).`,
          reload: data?.code === "NOTES_CHANGED",
        })
        requestFocus("save")
        return
      }
      if (data?.prospect) applyRecord(data.prospect as ProspectRecord)
      const text = [
        payload.status !== undefined ? `Saved. Status is now ${statusLabel(status)}.` : null,
        payload.notes !== undefined ? "Notes saved." : null,
      ]
        .filter(Boolean)
        .join(" ")
      setSaveResult({ tone: "success", text })
      requestFocus("save")
    } catch {
      setSaveResult({ tone: "error", text: "Nothing was saved. Check your connection and try again." })
      requestFocus("save")
    } finally {
      setSaving(false)
    }
  }

  const location = [record.sector, record.country].filter(Boolean).join(", ")
  const markTarget = (target: string) => (event: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) => {
    if (isPlainClick(event)) markHeadingFocus(target)
  }
  const navButton = cn(buttonVariants({ variant: "outline", size: "sm" }), "h-auto min-h-9 whitespace-normal py-1.5", LINK_FOCUS)

  const enquiriesCard =
    pipeline.enquiries.length > 0 ? (
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold leading-none tracking-tight">
            Inbound {pipeline.enquiries.length === 1 ? "enquiry" : `enquiries (${pipeline.enquiries.length})`}
          </h2>
        </CardHeader>
        <CardContent>
          <ol className="space-y-6">
            {pipeline.enquiries.map((enquiry, index) => (
              <li key={`${enquiry.at}-${index}`}>
                <h3 className="text-sm font-semibold">
                  {index === 0 ? "Latest: " : ""}
                  {INBOUND_SOURCE_LABELS[enquiry.source]}, {formatDay(enquiry.at)}
                </h3>
                <div className="mt-2">
                  <EnquiryDetails enquiry={enquiry} />
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    ) : null

  return (
    <div className="space-y-6">
      <LiveRegion message={message} />

      {queue ? (
        <nav
          aria-label="Queue"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <Link
            href={queue.listHref}
            onClick={markTarget("results")}
            className={cn("inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4", LINK_FOCUS)}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Back to {queueName(queue.filters)}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">
              <span className="sr-only">Position in this queue: </span>
              {queue.positionLabel}
            </p>
            {queue.prev ? (
              <Link href={queue.prev.href} onClick={markTarget(queue.prev.id)} className={navButton}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                Previous: {queue.prev.company}
              </Link>
            ) : null}
            {queue.next ? (
              <Link href={queue.next.href} onClick={markTarget(queue.next.id)} className={navButton}>
                Next: {queue.next.company}
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </nav>
      ) : (
        <p>
          <Link
            href="/admin/prospects"
            onClick={markTarget("results")}
            className={cn("inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4", LINK_FOCUS)}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to all prospects
          </Link>
        </p>
      )}

      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase text-teal-700 dark:text-teal-300">
            {record.tier === "inbound" ? "Inbound lead" : "Outreach prospect"}
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className={cn(
              "mt-2 break-words text-3xl font-semibold text-slate-950 [overflow-wrap:anywhere] dark:text-white",
              FOCUSABLE_HEADING,
            )}
          >
            {record.company}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            {location ? `${location}. ` : ""}
            Read the finding{pipeline.enquiries.length > 0 ? " and the enquiry" : ""}, check the draft, then send it
            or record what happened.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TierBadge tier={record.tier} />
          <StatusBadge status={record.status} />
          {pipeline.inboundOpen ? <InboundOpenBadge /> : null}
          {pipeline.followUpDue ? <FollowUpDueBadge /> : null}
          <span className="text-sm text-slate-600 dark:text-slate-400">Score {record.score}</span>
        </div>
      </header>

      {record.caution ? (
        <section
          aria-labelledby={fieldId("caution")}
          className="flex gap-3 rounded-md border-2 border-red-600 bg-red-50 p-4 text-red-950 dark:border-red-500 dark:bg-red-950/60 dark:text-red-50"
        >
          <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          <div>
            <h2 id={fieldId("caution")} className="text-base font-bold">
              Caution before contacting
            </h2>
            <p className="mt-1 text-sm font-medium">{record.caution}</p>
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {enquiryOpen ? enquiriesCard : null}

          <ProspectSendPanel
            prospect={record}
            emailConfig={emailConfig}
            outreach={outreach}
            next={queue?.next ?? null}
            onAnnounce={announce}
            onSent={applyRecord}
          />

          {enquiryOpen ? null : enquiriesCard}

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold leading-none tracking-tight">Verified findings</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {record.findings && record.findings.length > 0 ? (
                <ol className="space-y-2 pl-5 [list-style:decimal]">
                  {record.findings.map((finding, index) => (
                    <li key={`${finding.n}-${index}`} className="pl-1 text-sm leading-6">
                      {finding.text}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={cn("text-sm", MUTED_TEXT)}>No findings recorded.</p>
              )}

              {record.evidence ? (
                <div>
                  <h3 className={cn("text-sm font-medium", MUTED_TEXT)}>Evidence</h3>
                  <p className="mt-1 text-sm leading-6">{record.evidence}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold leading-none tracking-tight">Outcome</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl>
                <DetailRow label="Status">
                  <StatusBadge status={record.status} />
                </DetailRow>
                {enquiryOpen ? (
                  <DetailRow label="Enquiry">
                    Not answered yet
                    {pipeline.inboundSince ? `, since ${formatDay(pipeline.inboundSince)}` : ""}.
                  </DetailRow>
                ) : pipeline.inboundAnsweredOn ? (
                  <DetailRow label="Enquiry">Answered on {formatDay(pipeline.inboundAnsweredOn)}.</DetailRow>
                ) : null}
                <DetailRow label="Sent">
                  {pipeline.sentOn ? (
                    <>
                      {formatDay(pipeline.sentOn)}, {daysAgo(pipeline.daysSinceSent)}.
                      {pipeline.sentByHand ? (
                        <span className={cn("mt-1 block", MUTED_TEXT)}>
                          Marked as sent by hand. No email went out from here.
                        </span>
                      ) : pipeline.sendCount > 1 ? (
                        <span className={cn("mt-1 block", MUTED_TEXT)}>
                          {pipeline.sendCount} emails sent from here.
                        </span>
                      ) : null}
                    </>
                  ) : (
                    "Not sent"
                  )}
                </DetailRow>
                {record.status === "sent" && pipeline.followUpOn ? (
                  <DetailRow label="Follow-up">
                    {pipeline.followUpDue
                      ? `Due now, since ${formatDay(pipeline.followUpOn)}.`
                      : `Due on ${formatDay(pipeline.followUpOn)}.`}
                    {pipeline.followUps > 0 ? (
                      <span className={cn("mt-1 block", MUTED_TEXT)}>
                        No reply noted {pipeline.followUps === 1 ? "once" : `${pipeline.followUps} times`} so far.
                      </span>
                    ) : null}
                  </DetailRow>
                ) : null}
                {pipeline.repliedOn ? <DetailRow label="Replied">{formatDay(pipeline.repliedOn)}</DetailRow> : null}
                {pipeline.closedOn ? (
                  <DetailRow label="Closed">
                    {formatDay(pipeline.closedOn)}
                    {pipeline.outcome === "not_interested" ? ", not interested" : ""}
                  </DetailRow>
                ) : null}
              </dl>

              {record.status === "sent" ? (
                <div role="group" aria-labelledby={fieldId("outcome-buttons")}>
                  <h3 id={fieldId("outcome-buttons")} className="text-sm font-semibold">
                    Record what happened
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      onClick={() => runAction("replied")}
                      aria-disabled={actionBusy !== null}
                      className={INERT_BUTTON}
                    >
                      {actionBusy === "replied" ? "Saving" : "Replied"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => runAction("follow-up")}
                      aria-disabled={actionBusy !== null}
                      className={INERT_BUTTON}
                    >
                      {actionBusy === "follow-up" ? "Saving" : "No reply, follow up"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => runAction("not-interested")}
                      aria-disabled={actionBusy !== null}
                      className={INERT_BUTTON}
                    >
                      {actionBusy === "not-interested" ? "Saving" : "Not interested"}
                    </Button>
                  </div>
                  <p className={cn("mt-2 text-xs", MUTED_TEXT)}>
                    No reply, follow up moves the follow-up date 7 days on. Not interested sets the status to Dead.
                  </p>
                </div>
              ) : null}

              {enquiryOpen ? (
                <div>
                  <Button
                    type="button"
                    variant={record.status === "sent" ? "outline" : "default"}
                    onClick={() => runAction("answered")}
                    aria-disabled={actionBusy !== null}
                    className={INERT_BUTTON}
                  >
                    {actionBusy === "answered" ? "Saving" : "Mark enquiry as answered"}
                  </Button>
                  <p className={cn("mt-2 text-xs", MUTED_TEXT)}>
                    Use this after you reply from your inbox. A prospect with the status New or Sent moves to Replied.
                    Changing the status below also closes the enquiry.
                  </p>
                </div>
              ) : null}

              <div role="status" aria-live="polite">
                {actionResult ? (
                  <p ref={actionResultRef} tabIndex={-1} className={RESULT_CLASSES[actionResult.tone]}>
                    {actionResult.text}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold leading-none tracking-tight">Contact</h2>
            </CardHeader>
            <CardContent>
              <h3 className={cn("text-sm font-medium", MUTED_TEXT)}>Email address</h3>
              {record.emailAddress ? (
                <div className="mt-2 space-y-2">
                  <p className="break-all rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-800 dark:bg-slate-900">
                    {record.emailAddress}
                  </p>
                  <CopyButton
                    value={record.emailAddress}
                    label="Copy address"
                    announcement="Email address copied to the clipboard"
                    onAnnounce={announce}
                  />
                  {record.addressSource ? (
                    <p className={cn("text-xs", MUTED_TEXT)}>Where the address came from: {record.addressSource}</p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2 flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-50">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>No published address. Use LinkedIn instead.</span>
                </p>
              )}

              <dl className="mt-4">
                <DetailRow label="Contact role">{record.contactRole ?? "Not researched"}</DetailRow>
                <DetailRow label="Website">
                  {record.website ? (
                    <a
                      href={record.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn("inline-flex items-center gap-1 break-all underline underline-offset-4", LINK_FOCUS)}
                    >
                      {record.website}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ) : (
                    "Not recorded"
                  )}
                </DetailRow>
                <DetailRow label="Country">{record.country ?? "Not recorded"}</DetailRow>
                <DetailRow label="Sector">{record.sector ?? "Not recorded"}</DetailRow>
                <DetailRow label="Tier">
                  <TierBadge tier={record.tier} />
                </DetailRow>
                <DetailRow label="Sendability">{record.sendability ?? "Not assessed"}</DetailRow>
                <DetailRow label="Overlay">{record.overlay ?? "None detected"}</DetailRow>
                <DetailRow label="Accessibility statement">
                  {record.hasStatement ? "Published" : "None found"}
                  {record.statementNote ? (
                    <span className={cn("mt-1 block", MUTED_TEXT)}>{record.statementNote}</span>
                  ) : null}
                </DetailRow>
                <DetailRow label="Scanned">{formatDay(record.scannedAt)}</DetailRow>
                <DetailRow label="Added">{formatDay(record.createdAt)}</DetailRow>
                <DetailRow label="Last updated">{formatDay(record.updatedAt)}</DetailRow>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold leading-none tracking-tight">Status and notes</h2>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSave}>
                <div>
                  <Label htmlFor={fieldId("status")}>Status</Label>
                  <select
                    id={fieldId("status")}
                    aria-describedby={fieldId("status-hint")}
                    className={cn(SELECT_CLASSES, "mt-1.5")}
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    disabled={saving}
                  >
                    {Object.entries(STATUS_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <p id={fieldId("status-hint")} className={cn("mt-1 text-xs", MUTED_TEXT)}>
                    Choosing Sent for a prospect you emailed elsewhere records today as the send date, so it cannot be
                    emailed again from here by mistake. Any change of status closes an open enquiry.
                  </p>
                </div>

                <div>
                  <Label htmlFor={fieldId("notes")}>Your notes</Label>
                  <Textarea
                    id={fieldId("notes")}
                    aria-describedby={fieldId("notes-hint")}
                    className="mt-1.5 min-h-[8rem]"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    disabled={saving}
                    maxLength={5000}
                  />
                  <p id={fieldId("notes-hint")} className={cn("mt-1 text-xs", MUTED_TEXT)}>
                    What happened, who replied, what to do next. Notes and status are yours: re-running the seed
                    script never overwrites them.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" aria-disabled={!dirty || saving} className={INERT_BUTTON}>
                    {saving ? "Saving" : "Save changes"}
                  </Button>
                  {dirty && !saving ? <span className={cn("text-xs", MUTED_TEXT)}>Unsaved changes</span> : null}
                </div>

                <div role="status" aria-live="polite">
                  {saveResult ? (
                    <div className="space-y-2">
                      <p ref={saveResultRef} tabIndex={-1} className={RESULT_CLASSES[saveResult.tone]}>
                        {saveResult.text}
                      </p>
                      {saveResult.reload ? (
                        <Button type="button" variant="outline" size="sm" onClick={() => window.location.reload()}>
                          Reload this prospect
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
