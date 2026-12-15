"use client"

import { useId, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ExternalLink, Mail } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ContactStateBadge } from "@/components/admin/contact-ui"
import { LINK_FOCUS, LiveRegion, MUTED_TEXT, useAnnouncer } from "@/components/admin/prospect-ui"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { CONTACT_STATE_LABELS } from "@/lib/contact/states"
import type { ContactRecord } from "@/lib/contact/queries"
import { INBOUND_SOURCE_LABELS, type InboundEnquiry } from "@/lib/prospects/pipeline"
import { AUDITOR_PATH, isScanId, scanFragment } from "@/lib/tools/auditor-session"
import { cn } from "@/lib/utils"

const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
})

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : `${DATE_TIME.format(date)} IST`
}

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

function NewTabLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex items-center gap-1 break-all underline underline-offset-4", LINK_FOCUS)}
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

/** One enquiry as a labelled list. */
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
      {enquiry.service ? <DetailRow label="Service">{enquiry.service}</DetailRow> : null}
      {enquiry.package ? <DetailRow label="Package">{enquiry.package}</DetailRow> : null}
      {enquiry.legalDeadline ? (
        <DetailRow label="Legal deadline or demand letter">
          <strong className="font-semibold text-red-800 dark:text-red-300">Yes</strong>
        </DetailRow>
      ) : null}
      {enquiry.pagePath ? (
        <DetailRow label="Page">
          {isSitePath(enquiry.pagePath) ? <NewTabLink href={enquiry.pagePath}>{enquiry.pagePath}</NewTabLink> : enquiry.pagePath}
        </DetailRow>
      ) : null}
      {scanHref ? (
        <DetailRow label="Scan">
          <NewTabLink href={scanHref}>Open the scan result</NewTabLink>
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

type Change = { action: "answered" | "not-interested" } | { status: "won" | "new" }
type Result = { ok: boolean; text: string }

export function AdminContactDetailClient({ contact }: { contact: ContactRecord }) {
  const router = useRouter()
  const { message, announce } = useAnnouncer()
  const notesId = useId()
  const [busy, setBusy] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [notes, setNotes] = useState(contact.notes)
  const [notesBase, setNotesBase] = useState(contact.notes)
  const resultRef = useRef<HTMLParagraphElement>(null)

  const title = contact.name || contact.email || contact.label
  const subtitle = [contact.organisation, contact.website].filter(Boolean).join(", ")
  const canReopen = contact.tier === "inbound" && contact.state !== "needs-reply"

  async function patch(key: string, payload: Record<string, unknown>) {
    if (busy) return
    setBusy(key)
    setResult(null)
    try {
      const response = await fetch(`/api/admin/prospects/${contact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = (await response.json().catch(() => null)) as
        | { summary?: string; error?: string; prospect?: { notes?: string | null } }
        | null
      if (!response.ok) {
        const text = data?.error ?? "That did not save. Reload the page and try again."
        setResult({ ok: false, text })
        announce(text)
      } else {
        const text = key === "notes" ? "Notes saved." : (data?.summary ?? "Saved.")
        if (key === "notes") {
          const savedNotes = data?.prospect?.notes ?? ""
          setNotes(savedNotes)
          setNotesBase(savedNotes)
        }
        setResult({ ok: true, text })
        announce(text)
        router.refresh()
      }
    } catch {
      const text = "The server could not be reached. Nothing was saved."
      setResult({ ok: false, text })
      announce(text)
    } finally {
      setBusy(null)
      requestAnimationFrame(() => resultRef.current?.focus())
    }
  }

  const change = (key: string, body: Change) => patch(key, body)
  const replyHref = contact.email
    ? `mailto:${contact.email}?subject=${encodeURIComponent("Re: your enquiry to Accessibility.build")}`
    : null

  return (
    <div className="space-y-6">
      <LiveRegion message={message} />
      <Link
        href="/admin/contact"
        className={cn("inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4", LINK_FOCUS)}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All enquiries
      </Link>

      <AdminPageHeader
        eyebrow="Contact"
        title={title}
        description={subtitle || `Received ${formatDateTime(contact.receivedAt)}`}
        actions={<ContactStateBadge state={contact.state} label={CONTACT_STATE_LABELS[contact.state]} className="text-sm" />}
      />

      {result ? (
        <p
          ref={resultRef}
          tabIndex={-1}
          className={cn(
            "rounded-md border p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700",
            result.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200",
          )}
        >
          {result.text}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {contact.enquiries.length > 0 ? (
            contact.enquiries.map((enquiry, index) => (
              <Card key={`${enquiry.at}-${index}`}>
                <CardHeader className="pb-2">
                  <h2 className="text-lg font-semibold leading-none tracking-tight">
                    {index === 0 ? "Latest enquiry" : `Earlier enquiry, ${formatDateTime(enquiry.at)}`}
                  </h2>
                </CardHeader>
                <CardContent>
                  <EnquiryDetails enquiry={enquiry} />
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardHeader className="pb-2">
                <h2 className="text-lg font-semibold leading-none tracking-tight">Enquiry</h2>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className={MUTED_TEXT}>Received {formatDateTime(contact.createdAt)}. This enquiry was saved before details were stored field by field.</p>
                {contact.evidence ? <p className="whitespace-pre-wrap">{contact.evidence}</p> : null}
              </CardContent>
            </Card>
          )}

          {contact.findings.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <h2 className="text-lg font-semibold leading-none tracking-tight">Scan findings</h2>
              </CardHeader>
              <CardContent>
                {contact.scannedAt ? <p className={cn("mb-3 text-sm", MUTED_TEXT)}>Scanned {formatDateTime(contact.scannedAt)}</p> : null}
                <ol className="list-decimal space-y-2 pl-5 text-sm">
                  {contact.findings.map((finding) => (
                    <li key={finding.n}>{finding.text}</li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <h2 className="text-lg font-semibold leading-none tracking-tight">Reply</h2>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {contact.email ? <p className="break-all">{contact.email}</p> : <p className={MUTED_TEXT}>No email address was given.</p>}
              {contact.website ? (
                <p>
                  <NewTabLink href={/^https?:\/\//i.test(contact.website) ? contact.website : `https://${contact.website}`}>
                    {contact.website}
                  </NewTabLink>
                </p>
              ) : null}
              {replyHref ? (
                <a href={replyHref} className={cn(buttonVariants({ variant: "default" }), "w-full")}>
                  <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                  Reply by email
                </a>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <h2 className="text-lg font-semibold leading-none tracking-tight">Status</h2>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                <ContactStateBadge state={contact.state} label={CONTACT_STATE_LABELS[contact.state]} />
                {contact.state === "answered" && contact.answeredOn ? (
                  <span className={cn("ml-2", MUTED_TEXT)}>since {contact.answeredOn}</span>
                ) : null}
                {contact.state === "closed" && contact.closedOn ? (
                  <span className={cn("ml-2", MUTED_TEXT)}>since {contact.closedOn}</span>
                ) : null}
              </p>
              <div className="flex flex-wrap gap-2">
                {contact.state === "needs-reply" ? (
                  <Button type="button" disabled={busy !== null} onClick={() => change("answered", { action: "answered" })}>
                    {busy === "answered" ? "Saving" : "Mark as answered"}
                  </Button>
                ) : null}
                {contact.state === "answered" ? (
                  <Button type="button" variant="outline" disabled={busy !== null} onClick={() => change("won", { status: "won" })}>
                    {busy === "won" ? "Saving" : "Became a client"}
                  </Button>
                ) : null}
                {contact.state === "needs-reply" || contact.state === "answered" ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => change("not-interested", { action: "not-interested" })}
                  >
                    {busy === "not-interested" ? "Saving" : "Not interested"}
                  </Button>
                ) : null}
                {canReopen ? (
                  <Button type="button" variant="outline" disabled={busy !== null} onClick={() => change("reopen", { status: "new" })}>
                    {busy === "reopen" ? "Saving" : "Needs a reply again"}
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <h2 id={notesId} className="text-lg font-semibold leading-none tracking-tight">
                Notes
              </h2>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea aria-labelledby={notesId} value={notes} onChange={(event) => setNotes(event.target.value)} rows={8} />
              <Button
                type="button"
                variant="outline"
                disabled={busy !== null || notes.trim() === notesBase.trim()}
                onClick={() => patch("notes", { notes, notesBase })}
              >
                {busy === "notes" ? "Saving" : "Save notes"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
