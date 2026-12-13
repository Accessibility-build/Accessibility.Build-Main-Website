"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, Send, Settings2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  CopyButton,
  MUTED_TEXT,
  TierBadge,
  formatDay,
  markHeadingFocus,
  type ProspectRecord,
} from "@/components/admin/prospect-ui"
import { decideProspectSend, hasCaution, wasAlreadySent } from "@/lib/prospects/send-guards"
import { cn } from "@/lib/utils"

export type EmailConfig = {
  configured: boolean
  fromAddress: string | null
  replyTo: string | null
}

/** What the page knew about sending when it was drawn. The send route checks all of it again. */
export type OutreachFacts = {
  /** The daily limit in force. */
  cap: number
  /** Real sends in the last 24 hours, or null when the count could not be read. */
  sentInWindow: number | null
  /** ISO time of the oldest of those, which is the first to leave the window. */
  oldestInWindow: string | null
  /** The address is on the unsubscribe list or opted out. Null when the list could not be read. */
  suppressed: boolean | null
  /** ISO time the page was read. */
  now: string
}

/** The prospect after this one in the queue it was opened from. */
export type NextProspect = { id: string; company: string; href: string }

const RESULT_CLASSES = {
  success:
    "rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-950 outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-50 dark:focus-visible:ring-teal-300",
  error:
    "rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-950 outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-50 dark:focus-visible:ring-teal-300",
}

/** Buttons that must keep focus while they cannot be used: aria-disabled instead of disabled. */
const INERT_BUTTON = "aria-disabled:cursor-not-allowed aria-disabled:opacity-60"

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/**
 * Mirror of lib/email/templates.ts → renderProspectOutreachEmail, so the
 * preview shows exactly what will land in the recipient's inbox: the same
 * minimal, personal styling, the same link handling, the same opt-out line.
 */
function buildPreviewHtml(subject: string, body: string, includeOptOut: boolean): string {
  const linkify = (escaped: string): string =>
    escaped
      .replace(
        /\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<]*)?)/gi,
        (match) => {
          const href = match.startsWith("http") ? match : `https://${match}`
          return `<a href="${href}">${match}</a>`
        },
      )
      .replace(
        /\b([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\b/gi,
        (match) => `<a href="mailto:${match}">${match}</a>`,
      )

  const paragraphs = body.trim()
    ? body
        .trim()
        .split(/\n{2,}/)
        .map((block) => `<p>${linkify(escapeHtml(block)).replace(/\n/g, "<br />")}</p>`)
        .join("\n")
    : `<p style="color:#6b7280">Nothing to preview yet.</p>`

  const optOut =
    "If you would rather not hear from me, reply to this note and I will not write again."

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { margin: 0; padding: 0; background:#ffffff; -webkit-text-size-adjust:100%; }
  .wrap { max-width:560px; margin:0 auto; padding:32px 24px; }
  .wrap, .wrap p { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.65; color:#1f2937; }
  .wrap p { margin:0 0 16px; }
  .wrap p:last-of-type { margin-bottom:0; }
  .wrap a { color:#0f766e; text-decoration:underline; }
  .sig-rule { border:none; border-top:1px solid #e5e7eb; margin:28px 0 16px; }
  .optout { font-size:12px; line-height:1.5; color:#6b7280; margin:0; }
</style></head>
<body><div class="wrap">
${paragraphs}
${includeOptOut ? `<hr class="sig-rule" /><p class="optout">${escapeHtml(optOut)}</p>` : ""}
</div></body></html>`
}

type SendResult = { tone: "success" | "error"; text: string }
type Busy = "send" | "send-next" | "test" | null
type FocusTarget = "confirm" | "review" | "result"

/**
 * Writes, previews and sends the outreach email for one prospect.
 *
 * Every real send goes through a confirmation step that names the recipient,
 * the subject and the daily count. Focus moves into that step when it opens,
 * back to the button that opened it on Cancel, and to the result when the send
 * finishes; "Send and open next" moves it to the next prospect's heading. A
 * button never becomes `disabled` while it has focus (the browser would drop
 * focus to the page); it is marked aria-disabled and ignores presses instead.
 */
export function ProspectSendPanel({
  prospect,
  emailConfig,
  outreach,
  next,
  onSent,
  onAnnounce,
}: {
  prospect: ProspectRecord
  emailConfig: EmailConfig
  outreach: OutreachFacts
  next: NextProspect | null
  onSent: (updated: ProspectRecord) => void
  onAnnounce: (message: string) => void
}) {
  const router = useRouter()
  const uid = useId()
  const fieldId = (name: string) => `${uid}-${name}`

  const [subject, setSubject] = useState(prospect.subject ?? "")
  const [body, setBody] = useState(prospect.emailBody ?? "")
  const [includeOptOut, setIncludeOptOut] = useState(true)
  const [showPreview, setShowPreview] = useState(false)
  const [cautionRead, setCautionRead] = useState(false)

  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState<Busy>(null)
  const [result, setResult] = useState<SendResult | null>(null)
  const [sentInWindow, setSentInWindow] = useState(outreach.sentInWindow)

  const reviewRef = useRef<HTMLButtonElement>(null)
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLParagraphElement>(null)
  const [focusRequest, setFocusRequest] = useState<{ target: FocusTarget; seq: number } | null>(null)

  // Focus moves after React has drawn the element it is going to.
  useEffect(() => {
    if (!focusRequest) return
    const target =
      focusRequest.target === "confirm"
        ? confirmHeadingRef.current
        : focusRequest.target === "review"
          ? reviewRef.current
          : resultRef.current
    target?.focus()
  }, [focusRequest])

  const requestFocus = (target: FocusTarget) =>
    setFocusRequest((previous) => ({ target, seq: (previous?.seq ?? 0) + 1 }))

  const cautionNote = hasCaution(prospect.caution) ? (prospect.caution ?? "").trim() : null
  const alreadySent = wasAlreadySent({ sentAt: prospect.sentAt, status: prospect.status })

  // The checks that no tick box can overcome, worked out with the same rules as the send route.
  const hardBlock = useMemo(() => {
    const decision = decideProspectSend({
      isTest: false,
      emailAddress: prospect.emailAddress,
      tier: prospect.tier,
      status: prospect.status,
      caution: prospect.caution,
      cautionAcknowledged: true,
      sentAt: prospect.sentAt ? new Date(prospect.sentAt) : null,
      confirmResend: true,
      // Unknown is left to the send route, which refuses when it still cannot read the list.
      suppressed: outreach.suppressed === true,
      sentInWindow: sentInWindow ?? 0,
      oldestInWindow: outreach.oldestInWindow ? new Date(outreach.oldestInWindow) : null,
      cap: outreach.cap,
      now: new Date(outreach.now),
    })
    return decision.ok ? null : decision.message
  }, [prospect, outreach, sentInWindow])

  const draftReady = subject.trim().length > 0 && body.trim().length > 0
  const blockedReason = !emailConfig.configured
    ? "Email sending is not configured."
    : hardBlock
      ? hardBlock
      : !draftReady
        ? "Write a subject and a body first."
        : cautionNote && !cautionRead
          ? "Tick the box under the caution note first."
          : null
  const canReview = blockedReason === null && busy === null
  const canTest = emailConfig.configured && Boolean(emailConfig.replyTo) && draftReady && busy === null
  const locked = confirming || busy !== null

  const previewHtml = useMemo(
    () => buildPreviewHtml(subject, body, includeOptOut),
    [subject, body, includeOptOut],
  )

  async function post(payload: Record<string, unknown>) {
    const response = await fetch(`/api/admin/prospects/${prospect.id}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    const data = await response.json().catch(() => null)
    return { response, data }
  }

  async function handleTest() {
    if (!canTest) return
    setBusy("test")
    setResult(null)
    try {
      const { response, data } = await post({
        subject: subject.trim(),
        body: body.trim(),
        includeOptOut,
        test: true,
      })
      if (!response.ok) {
        setResult({ tone: "error", text: data?.error ?? `The test was not sent (error ${response.status}).` })
        return
      }
      setResult({ tone: "success", text: `Test sent to ${data?.to ?? "your inbox"}. Check how it looks.` })
    } catch {
      setResult({ tone: "error", text: "The test was not sent. Check your connection and try again." })
    } finally {
      setBusy(null)
    }
  }

  function openConfirmation() {
    if (!canReview) return
    setResult(null)
    setConfirming(true)
    requestFocus("confirm")
  }

  function cancelConfirmation() {
    if (busy !== null) return
    setConfirming(false)
    requestFocus("review")
  }

  async function send(openNext: boolean) {
    if (busy !== null) return
    setBusy(openNext ? "send-next" : "send")
    setResult(null)
    let navigating = false

    try {
      const { response, data } = await post({
        subject: subject.trim(),
        body: body.trim(),
        includeOptOut,
        acknowledgeCaution: cautionNote ? cautionRead : undefined,
        confirmResend: alreadySent ? true : undefined,
      })

      if (!response.ok) {
        setConfirming(false)
        setResult({ tone: "error", text: data?.error ?? `Nothing was sent (error ${response.status}).` })
        requestFocus("result")
        return
      }

      if (typeof data?.sentInWindow === "number") setSentInWindow(data.sentInWindow)
      const updated = (data?.prospect ?? null) as ProspectRecord | null
      if (updated) onSent(updated)

      const sentLine = `Sent to ${data?.to ?? prospect.emailAddress}.`
      const warning = typeof data?.warning === "string" ? data.warning : null

      if (openNext && next && !warning) {
        toast.success(`${sentLine} Opening ${next.company}.`)
        navigating = true
        markHeadingFocus(next.id)
        router.push(next.href)
        return
      }

      setConfirming(false)
      if (warning) {
        setResult({ tone: "error", text: `${sentLine} ${warning}` })
      } else {
        setResult({
          tone: "success",
          text: `${sentLine} Status is now Sent. When they answer, record it under Outcome.`,
        })
      }
      requestFocus("result")
    } catch {
      setConfirming(false)
      setResult({
        tone: "error",
        text: "The send could not be confirmed. Check your connection, then reload the page to see whether it went before trying again.",
      })
      requestFocus("result")
    } finally {
      // While the next prospect loads, the buttons stay inert so nothing is sent twice.
      if (!navigating) setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="flex items-center gap-2 text-lg font-semibold leading-none tracking-tight">
          <Send className="h-5 w-5" aria-hidden="true" />
          Send email
        </h2>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Delivery configuration status */}
        {emailConfig.configured ? (
          <div className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <Settings2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p>
                From <span className="font-medium text-slate-800 dark:text-slate-200">{emailConfig.fromAddress ?? "unknown sender"}</span>
              </p>
              <p>
                Replies go to{" "}
                <span className="font-medium text-slate-800 dark:text-slate-200">{emailConfig.replyTo ?? "the sending address"}</span>
              </p>
            </div>
          </div>
        ) : (
          <div
            role="note"
            className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-50"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">Email sending is not configured yet.</p>
              <p className="mt-1 text-xs">
                Add <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">RESEND_API_KEY</code> and{" "}
                <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">RESEND_FROM_ADDRESS</code> to the
                environment, then redeploy. You can still edit and preview the draft below.
              </p>
            </div>
          </div>
        )}

        {/* Recipient and the checks that decide whether a real send is possible */}
        <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              <span className={MUTED_TEXT}>To </span>
              {prospect.emailAddress ? (
                <span className="break-all font-mono font-medium">{prospect.emailAddress}</span>
              ) : (
                <span className="font-medium text-amber-800 dark:text-amber-300">No published address</span>
              )}
            </p>
            <TierBadge tier={prospect.tier} />
          </div>
          {hardBlock ? (
            <p id={fieldId("hard-block")} className="mt-2 flex items-start gap-2 text-sm text-amber-900 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{hardBlock}</span>
            </p>
          ) : null}
          {outreach.suppressed === null && prospect.emailAddress ? (
            <p className={cn("mt-2 text-sm", MUTED_TEXT)}>
              The unsubscribe list could not be read when this page loaded. It is checked again when you send.
            </p>
          ) : null}
          {alreadySent ? (
            <p className="mt-2 flex items-start gap-2 text-sm text-sky-900 dark:text-sky-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {prospect.pipeline.sentByHand
                  ? `Marked as sent by hand on ${formatDay(prospect.sentAt)}. A real send now counts as a second email.`
                  : prospect.sentAt
                    ? `Already emailed on ${formatDay(prospect.sentAt)}. Sending again needs a second confirmation.`
                    : "Already marked as sent. Sending again needs a second confirmation."}
              </span>
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor={fieldId("subject")}>Subject</Label>
          <Input
            id={fieldId("subject")}
            className="mt-1.5"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={300}
            disabled={locked}
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={fieldId("body")}>Body</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowPreview((value) => !value)}
              aria-pressed={showPreview}
            >
              {showPreview ? (
                <EyeOff className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              Preview
            </Button>
          </div>
          <Textarea
            id={fieldId("body")}
            aria-describedby={fieldId("body-hint")}
            className="mt-1.5 min-h-[13rem] font-mono text-sm leading-6"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={20000}
            disabled={locked}
          />
          <p id={fieldId("body-hint")} className={cn("mt-1 text-xs", MUTED_TEXT)}>
            Plain text; a blank line starts a new paragraph. Sent as a plain, personal email with no logo or buttons.
            What you send is saved on this prospect.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <CopyButton
              value={subject}
              label="Copy subject"
              announcement="Subject copied to the clipboard"
              onAnnounce={onAnnounce}
            />
            <CopyButton
              value={body}
              label="Copy body"
              announcement="Body copied to the clipboard"
              onAnnounce={onAnnounce}
            />
            <CopyButton
              value={subject || body ? `Subject: ${subject}\n\n${body}` : null}
              label="Copy subject and body"
              announcement="Subject and body copied to the clipboard"
              onAnnounce={onAnnounce}
            />
          </div>
        </div>

        {showPreview ? (
          <div>
            <p className={cn("mb-1.5 text-xs font-medium", MUTED_TEXT)}>
              Preview: the email as it will arrive
            </p>
            <div className="overflow-hidden rounded-md border border-slate-200 bg-white dark:border-slate-700">
              <iframe title="Email preview" srcDoc={previewHtml} className="h-80 w-full border-0 bg-white" sandbox="" />
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3 dark:border-slate-800">
          <Label htmlFor={fieldId("optout")} className="text-sm font-normal">
            Add a one-line opt-out
            <span className={cn("mt-0.5 block text-xs", MUTED_TEXT)}>
              Standard for cold business email, and expected in the UK, Ireland and Canada.
            </span>
          </Label>
          <Switch
            id={fieldId("optout")}
            checked={includeOptOut}
            onCheckedChange={setIncludeOptOut}
            disabled={locked}
          />
        </div>

        {cautionNote ? (
          <div className="rounded-md border-2 border-red-600 bg-red-50 p-3 text-red-950 dark:border-red-500 dark:bg-red-950/50 dark:text-red-50">
            <p className="text-sm font-semibold">Caution: {cautionNote}</p>
            <label className="mt-2 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={cautionRead}
                onChange={(event) => setCautionRead(event.target.checked)}
                disabled={locked}
                className="mt-0.5 h-5 w-5 shrink-0 accent-red-700"
              />
              <span>I have read the caution note and still want to email this prospect.</span>
            </label>
          </div>
        ) : null}

        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              ref={reviewRef}
              type="button"
              onClick={openConfirmation}
              aria-disabled={!canReview || confirming}
              aria-describedby={
                blockedReason ? (blockedReason === hardBlock ? fieldId("hard-block") : fieldId("blocked")) : undefined
              }
              className={INERT_BUTTON}
            >
              <Send className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {alreadySent ? "Review a second email" : "Review and send"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleTest}
              aria-disabled={!canTest}
              className={INERT_BUTTON}
            >
              {busy === "test" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {busy === "test" ? "Sending the test" : "Send a test to me"}
            </Button>
          </div>
          {blockedReason && blockedReason !== hardBlock ? (
            <p id={fieldId("blocked")} className={cn("text-sm", MUTED_TEXT)}>
              Sending is not available: {blockedReason}
            </p>
          ) : null}
          <p className={cn("text-sm", MUTED_TEXT)}>
            {sentInWindow === null
              ? `Daily limit: ${outreach.cap} emails in any 24 hours. The count could not be read just now.`
              : `Sent in the last 24 hours: ${sentInWindow} of ${outreach.cap}.`}
          </p>
        </div>

        {confirming ? (
          <div
            role="group"
            aria-labelledby={fieldId("confirm-heading")}
            className="rounded-md border-2 border-teal-700 bg-teal-50 p-4 text-slate-950 dark:border-teal-300 dark:bg-teal-950/40 dark:text-slate-50"
          >
            <h3
              id={fieldId("confirm-heading")}
              ref={confirmHeadingRef}
              tabIndex={-1}
              className="rounded-sm text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-teal-300"
            >
              {alreadySent ? "Send a second email to this prospect?" : "Send this email now?"}
            </h3>
            <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="font-medium">To</dt>
              <dd className="break-all">{prospect.emailAddress}</dd>
              <dt className="font-medium">Subject</dt>
              <dd className="[overflow-wrap:anywhere]">{subject.trim()}</dd>
              {alreadySent ? (
                <>
                  <dt className="font-medium">Earlier email</dt>
                  <dd>{prospect.sentAt ? formatDay(prospect.sentAt) : "Marked as sent, no date"}</dd>
                </>
              ) : null}
              {cautionNote ? (
                <>
                  <dt className="font-medium">Caution note</dt>
                  <dd>Read and accepted</dd>
                </>
              ) : null}
              <dt className="font-medium">Daily limit</dt>
              <dd>
                {sentInWindow === null
                  ? `Up to ${outreach.cap} in any 24 hours`
                  : `${sentInWindow} of ${outreach.cap} used in the last 24 hours`}
              </dd>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {next ? (
                <Button
                  type="button"
                  onClick={() => send(true)}
                  aria-disabled={busy !== null}
                  className={cn(INERT_BUTTON, "h-auto min-h-10 whitespace-normal text-left")}
                >
                  {busy === "send-next" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  {busy === "send-next" ? "Sending" : `Send and open next: ${next.company}`}
                </Button>
              ) : null}
              <Button
                type="button"
                variant={next ? "outline" : "default"}
                onClick={() => send(false)}
                aria-disabled={busy !== null}
                className={INERT_BUTTON}
              >
                {busy === "send" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {busy === "send" ? "Sending" : next ? "Send and stay here" : "Send"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={cancelConfirmation}
                aria-disabled={busy !== null}
                className={INERT_BUTTON}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : null}

        <div role="status" aria-live="polite">
          {result ? (
            <p ref={resultRef} tabIndex={-1} className={RESULT_CLASSES[result.tone]}>
              {result.text}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
