'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Copy, Eraser, Eye, FileText, Loader2, Mail, Megaphone, RefreshCw, Send, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  MARKETING_EMAIL_TEMPLATES,
  getMarketingCategoryLabel,
  type MarketingEmailTemplate,
} from '@/lib/marketing-templates'

type MarketingAudience = 'active_users' | 'newsletter_subscribers' | 'all_contacts'

type AudienceCounts = {
  activeUsers: number
  newsletterSubscribers: number
  allContacts: number
}

/** Where every newsletter row and account stands, as counts (no addresses). */
type AudienceBreakdown = {
  newsletter: {
    subscribed: number
    pendingConfirmation: number
    pendingExpired: number
    unsubscribed: number
    inactive: number
  }
  accounts: {
    total: number
    active: number
    inactive: number
    optedOut: number
  }
  suppressedAddresses: number
}

type MarketingConfigResponse = {
  emailServiceEnabled: boolean
  marketingEmailEnabled: boolean
  fromAddress: string | null
  audienceCounts: AudienceCounts
  /** People left out of each audience because they unsubscribed. */
  unsubscribedCounts?: AudienceCounts
  audienceBreakdown?: AudienceBreakdown
}

/** What the server answers for one batch, or for a batch it refused. */
type CampaignBatchPayload = {
  error?: string
  code?: string
  campaignId?: string
  cursor?: string
  done?: boolean
  halted?: boolean
  haltReason?: string | null
  remaining?: number
  auditRecorded?: boolean
  totals?: { processed: number; sent: number; skipped: number; failed: number }
  summary?: MarketingSendSummary
  failedRecipients?: Array<{ email: string; error: string }>
  /** On a refusal: how far the server's record says the campaign has got. */
  latest?: {
    cursor: string
    done: boolean
    remaining: number
    totals: { processed: number; sent: number; skipped: number; failed: number }
  } | null
}

/**
 * A campaign's id, made in the browser when the composer opens and sent with every batch. The
 * server refuses a batch it has already recorded under the id, so a second press of Send, a
 * second tab or a replayed request cannot send the campaign again. A v4 UUID: the server checks.
 */
function newCampaignId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

type MarketingSendSummary = {
  audience: MarketingAudience
  requestedRecipients: number
  processedRecipients: number
  sent: number
  failed: number
}

/** Exactly what is being sent. Captured once, so editing the form mid-send changes nothing. */
type CampaignRequest = {
  audience: MarketingAudience
  subject: string
  preheader?: string
  heading?: string
  body: string
  ctaLabel?: string
  ctaUrl?: string
  reason: string
  limit?: number
}

/**
 * A campaign goes out in batches, one request each. The server answers every
 * batch with a cursor; passing it back carries on from there.
 */
type CampaignProgress = {
  campaignId: string
  cursor: string
  audience: MarketingAudience
  subject: string
  processed: number
  sent: number
  skipped: number
  failed: number
  remaining: number
  state: 'sending' | 'stopped' | 'halted' | 'done'
  note: string | null
}

/** Kept in this browser until the campaign finishes, so a closed tab or a reload does not lose its place. */
type SavedCampaign = {
  request: CampaignRequest
  progress: CampaignProgress
  savedAt: string
}

const SAVED_CAMPAIGN_KEY = 'admin-marketing-campaign-in-progress'

function readSavedCampaign(): SavedCampaign | null {
  try {
    const raw = window.localStorage.getItem(SAVED_CAMPAIGN_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw) as SavedCampaign
    return saved?.progress?.campaignId && saved.progress.cursor && saved.request?.subject ? saved : null
  } catch {
    return null
  }
}

function writeSavedCampaign(saved: SavedCampaign | null) {
  try {
    if (saved) window.localStorage.setItem(SAVED_CAMPAIGN_KEY, JSON.stringify(saved))
    else window.localStorage.removeItem(SAVED_CAMPAIGN_KEY)
  } catch {
    // Storage can be blocked. The cursor is also in the admin audit log.
  }
}

const DEFAULT_COUNTS: AudienceCounts = {
  activeUsers: 0,
  newsletterSubscribers: 0,
  allContacts: 0,
}

const AUDIENCE_LABELS: Record<MarketingAudience, string> = {
  active_users: 'Active Users',
  newsletter_subscribers: 'Newsletter Subscribers',
  all_contacts: 'All Contacts (Deduplicated)',
}

export function AdminMarketingClient() {
  const [config, setConfig] = useState<MarketingConfigResponse | null>(null)
  const [configLoading, setConfigLoading] = useState(false)
  const [configError, setConfigError] = useState<string | null>(null)

  const [subject, setSubject] = useState('')
  const [preheader, setPreheader] = useState('')
  const [heading, setHeading] = useState('')
  const [body, setBody] = useState('')
  const [ctaLabel, setCtaLabel] = useState('')
  const [ctaUrl, setCtaUrl] = useState('')
  const [reason, setReason] = useState('')
  const [audience, setAudience] = useState<MarketingAudience>('all_contacts')
  const [recipientLimit, setRecipientLimit] = useState('')
  const [testEmail, setTestEmail] = useState('')

  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null)

  const [testLoading, setTestLoading] = useState(false)
  const [campaignLoading, setCampaignLoading] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [testSuccessMessage, setTestSuccessMessage] = useState<string | null>(null)
  const [campaignSummary, setCampaignSummary] = useState<MarketingSendSummary | null>(null)
  const [campaignFailedRecipients, setCampaignFailedRecipients] = useState<
    Array<{ email: string; error: string }>
  >([])

  // Batch-by-batch progress of the campaign being sent, and one found in this
  // browser from an earlier visit that never finished.
  const [campaignProgress, setCampaignProgress] = useState<CampaignProgress | null>(null)
  const [savedCampaign, setSavedCampaign] = useState<SavedCampaign | null>(null)
  const [stopPending, setStopPending] = useState(false)
  const stopRequested = useRef(false)
  const activeRequest = useRef<CampaignRequest | null>(null)
  // One campaign request loop at a time: a double click on Confirm starts it once.
  const campaignInFlight = useRef(false)
  const sendButtonRef = useRef<HTMLButtonElement>(null)
  // The id of the campaign this composer sends. Made in the browser (the server one is discarded:
  // it is never shown or sent) and replaced only by "Start a new campaign".
  const [composerCampaignId, setComposerCampaignId] = useState(() =>
    typeof window === 'undefined' ? '' : newCampaignId()
  )

  // Recipient review: the actual list of who will receive the campaign.
  const [recipientList, setRecipientList] = useState<Array<{ email: string; name: string | null }>>([])
  const [recipientAudience, setRecipientAudience] = useState<MarketingAudience | null>(null)
  const [recipientLoading, setRecipientLoading] = useState(false)
  const [recipientError, setRecipientError] = useState<string | null>(null)
  const [recipientCopyMessage, setRecipientCopyMessage] = useState<string | null>(null)
  const [recipientSearch, setRecipientSearch] = useState('')

  // Hard confirmation gate before a real campaign send.
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmValue, setConfirmValue] = useState('')

  const loadRecipients = useCallback(async (target: MarketingAudience) => {
    try {
      setRecipientLoading(true)
      setRecipientError(null)
      setRecipientCopyMessage(null)
      const response = await fetch(`/api/admin/marketing?recipients=${target}`, { cache: 'no-store' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load recipients')
      }
      setRecipientList(payload.recipients || [])
      setRecipientAudience(target)
    } catch (error) {
      setRecipientError(error instanceof Error ? error.message : 'Failed to load recipients')
      setRecipientList([])
      setRecipientAudience(null)
    } finally {
      setRecipientLoading(false)
    }
  }, [])

  const loadConfig = useCallback(async () => {
    try {
      setConfigLoading(true)
      setConfigError(null)

      const response = await fetch('/api/admin/marketing', {
        method: 'GET',
        cache: 'no-store',
      })
      const payload = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load marketing configuration')
      }

      setConfig(payload as MarketingConfigResponse)
    } catch (error) {
      setConfigError(error instanceof Error ? error.message : 'Failed to load marketing configuration')
    } finally {
      setConfigLoading(false)
    }
  }, [])

  const loadSavedCampaign = useCallback(async () => {
    setSavedCampaign(readSavedCampaign())
  }, [])

  useEffect(() => {
    loadConfig()
    loadSavedCampaign()
  }, [loadConfig, loadSavedCampaign])

  const applyTemplate = useCallback((template: MarketingEmailTemplate) => {
    setSubject(template.subject)
    setPreheader(template.preheader)
    setHeading(template.heading)
    setBody(template.body)
    setCtaLabel(template.ctaLabel ?? '')
    setCtaUrl(template.ctaUrl ?? '')
    setReason(template.reason)
    setActiveTemplateId(template.id)
    setSendError(null)
    setTestSuccessMessage(null)
    setCampaignSummary(null)
    setCampaignFailedRecipients([])
  }, [])

  const clearForm = useCallback(() => {
    setSubject('')
    setPreheader('')
    setHeading('')
    setBody('')
    setCtaLabel('')
    setCtaUrl('')
    setReason('')
    setActiveTemplateId(null)
  }, [])

  const canSend = useMemo(() => {
    const hasCtaPair = (ctaLabel.trim().length > 0 && ctaUrl.trim().length > 0) || (!ctaLabel.trim() && !ctaUrl.trim())

    return (
      subject.trim().length >= 3 &&
      body.trim().length >= 10 &&
      reason.trim().length >= 8 &&
      hasCtaPair
    )
  }, [subject, body, reason, ctaLabel, ctaUrl])

  const sendTestEmail = async () => {
    try {
      setSendError(null)
      setTestSuccessMessage(null)
      setCampaignSummary(null)
      setCampaignFailedRecipients([])
      setTestLoading(true)

      const response = await fetch('/api/admin/marketing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'send_test',
          testEmail: testEmail.trim(),
          subject: subject.trim(),
          preheader: preheader.trim() || undefined,
          heading: heading.trim() || undefined,
          body: body.trim(),
          ctaLabel: ctaLabel.trim() || undefined,
          ctaUrl: ctaUrl.trim() || undefined,
          reason: reason.trim() || 'Marketing test email from admin panel',
        }),
      })

      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to send test email')
      }

      const message = payload.message || 'Test email sent successfully'
      setTestSuccessMessage(message)
      toast.success('Test email sent', { description: message })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send test email'
      setSendError(message)
      toast.error('Test email not sent', { description: message })
    } finally {
      setTestLoading(false)
    }
  }

  // Sends one batch per request and keeps going until the server reports
  // nothing left, the admin presses Stop, or the email service halts the send.
  // `resume` carries on a campaign from the cursor of its last finished batch.
  // `expectedRecipients` is the count the admin typed; the server checks it on the first batch.
  const runCampaign = async (request: CampaignRequest, resume?: CampaignProgress, expectedRecipients?: number) => {
    if (campaignInFlight.current) return
    const campaignId = resume?.campaignId ?? composerCampaignId
    if (!campaignId) return
    campaignInFlight.current = true

    stopRequested.current = false
    activeRequest.current = request
    setStopPending(false)
    setSendError(null)
    setTestSuccessMessage(null)
    setCampaignSummary(null)
    setSavedCampaign(null)
    if (!resume) {
      setCampaignFailedRecipients([])
      setCampaignProgress(null)
    } else {
      setCampaignProgress({ ...resume, state: 'sending', note: null })
    }
    setCampaignLoading(true)

    let cursor = resume?.cursor
    let firstBatch = !resume
    let auditWarningShown = false

    const progressAt = (
      at: { cursor: string; remaining: number; totals?: CampaignBatchPayload['totals'] },
      state: CampaignProgress['state'],
      note: string | null
    ): CampaignProgress => ({
      campaignId,
      cursor: at.cursor,
      audience: request.audience,
      subject: request.subject,
      processed: at.totals?.processed ?? 0,
      sent: at.totals?.sent ?? 0,
      skipped: at.totals?.skipped ?? 0,
      failed: at.totals?.failed ?? 0,
      remaining: at.remaining,
      state,
      note,
    })

    try {
      for (;;) {
        const response = await fetch('/api/admin/marketing', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'send_campaign',
            ...request,
            campaignId,
            cursor,
            ...(firstBatch && expectedRecipients ? { expectedRecipients } : {}),
          }),
        })

        const payload = (await response.json().catch(() => ({}))) as CampaignBatchPayload
        if (!response.ok) {
          // The server's record of this campaign is further on than this page: that part has
          // been sent already. Show where it got to, and resume from there.
          if (payload.code === 'batch_already_completed' && payload.latest?.cursor) {
            const progress = progressAt(
              payload.latest,
              payload.latest.done ? 'done' : 'stopped',
              'This campaign had already got further than this page knew, so nothing was sent again. Resume carries on from where it got to.'
            )
            setCampaignProgress(progress)
            if (payload.latest.done) writeSavedCampaign(null)
            else writeSavedCampaign({ request, progress, savedAt: new Date().toISOString() })
            toast.warning('That part was already sent', { description: payload.error })
            return
          }
          if (payload.code === 'campaign_already_sent') {
            writeSavedCampaign(null)
            setCampaignProgress(
              payload.latest?.cursor
                ? progressAt(payload.latest, 'done', payload.error ?? null)
                : (previous) => (previous ? { ...previous, state: 'done', note: payload.error ?? null } : previous)
            )
            toast.info('Campaign already sent', { description: payload.error })
            return
          }
          if (payload.code === 'audience_changed') void loadConfig()
          throw new Error(payload.error || 'Failed to send campaign')
        }

        firstBatch = false
        cursor = payload.cursor as string

        let note: string | null = payload.halted ? payload.haltReason || 'The email service stopped the send.' : null
        if (payload.auditRecorded === false) {
          note = `${note ? `${note} ` : ''}The audit log did not record the last batch, so the server could not refuse it a second time. This page still knows where the campaign got to: keep it open until the campaign finishes.`
          if (!auditWarningShown) {
            auditWarningShown = true
            toast.warning('Audit log entry missing', { description: 'A batch went out but was not recorded. See the note under the progress bar.', duration: 15000 })
          }
        }

        const stopping = stopRequested.current && !payload.done
        const progress = progressAt(
          { cursor, remaining: payload.remaining ?? 0, totals: payload.totals },
          payload.done ? 'done' : payload.halted ? 'halted' : stopping ? 'stopped' : 'sending',
          note
        )
        setCampaignProgress(progress)

        const failures = payload.failedRecipients
        if (Array.isArray(failures) && failures.length > 0) {
          setCampaignFailedRecipients((previous) => [...previous, ...failures].slice(0, 200))
        }

        if (payload.done) {
          writeSavedCampaign(null)
          if (payload.summary) setCampaignSummary(payload.summary)
          toast.success('Campaign sent', {
            description: `${progress.sent.toLocaleString()} sent, ${progress.skipped.toLocaleString()} skipped, ${progress.failed.toLocaleString()} failed.`,
          })
          break
        }

        writeSavedCampaign({ request, progress, savedAt: new Date().toISOString() })

        if (payload.halted) {
          toast.warning('Campaign paused by the email service', {
            description: `${progress.remaining.toLocaleString()} still to go. ${note ?? ''} Resume when the service is ready.`,
            duration: 15000,
          })
          break
        }
        if (stopping) {
          toast.info('Campaign stopped', {
            description: `${progress.sent.toLocaleString()} sent so far, ${progress.remaining.toLocaleString()} still to go. Resume carries on from here.`,
          })
          break
        }
      }

      await loadConfig()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send campaign'
      setSendError(message)
      toast.error('Campaign not sent', { description: message, duration: 15000 })
      // Keep the place reached so far. The batch that failed may or may not
      // have gone out; resuming asks for it again and no one gets it twice.
      setCampaignProgress((previous) =>
        previous && previous.state === 'sending'
          ? { ...previous, state: 'stopped', note: 'The last request did not finish. Resume to carry on from the last completed batch.' }
          : previous
      )
    } finally {
      campaignInFlight.current = false
      setCampaignLoading(false)
      setStopPending(false)
    }
  }

  const sendCampaign = (expectedRecipients: number) => {
    const numericLimit = recipientLimit.trim().length > 0 ? Number.parseInt(recipientLimit, 10) : undefined

    return runCampaign(
      {
        audience,
        subject: subject.trim(),
        preheader: preheader.trim() || undefined,
        heading: heading.trim() || undefined,
        body: body.trim(),
        ctaLabel: ctaLabel.trim() || undefined,
        ctaUrl: ctaUrl.trim() || undefined,
        reason: reason.trim(),
        limit: Number.isInteger(numericLimit) ? numericLimit : undefined,
      },
      undefined,
      expectedRecipients
    )
  }

  // A new id for the composer. Sending after this is a new campaign, which reaches everyone in
  // the audience again, including people who got the last one.
  const startNewCampaign = () => {
    if (campaignInFlight.current) return
    writeSavedCampaign(null)
    setComposerCampaignId(newCampaignId())
    setCampaignProgress(null)
    setCampaignSummary(null)
    setCampaignFailedRecipients([])
    setSendError(null)
    setConfirmOpen(false)
    setConfirmValue('')
    activeRequest.current = null
    toast.info('Ready for a new campaign', {
      description: 'Sending now starts a new campaign. It goes to everyone in the audience, including people who got the last one.',
    })
  }

  const requestStop = () => {
    stopRequested.current = true
    setStopPending(true)
  }

  // Carries on the campaign shown in the progress panel with the exact
  // content it started with, not whatever is in the form now.
  const resumeCampaign = () => {
    if (campaignProgress && activeRequest.current) {
      void runCampaign(activeRequest.current, campaignProgress)
    }
  }

  // Puts an interrupted campaign's content back in the form, so the preview
  // shows what is being sent, then carries on from where it stopped.
  const resumeSavedCampaign = (saved: SavedCampaign) => {
    setAudience(saved.request.audience)
    setSubject(saved.request.subject)
    setPreheader(saved.request.preheader ?? '')
    setHeading(saved.request.heading ?? '')
    setBody(saved.request.body)
    setCtaLabel(saved.request.ctaLabel ?? '')
    setCtaUrl(saved.request.ctaUrl ?? '')
    setReason(saved.request.reason)
    setRecipientLimit(saved.request.limit ? String(saved.request.limit) : '')
    void runCampaign(saved.request, saved.progress)
  }

  const discardSavedCampaign = () => {
    writeSavedCampaign(null)
    setSavedCampaign(null)
  }

  const audienceCounts = config?.audienceCounts || DEFAULT_COUNTS
  const serviceReady = Boolean(config?.emailServiceEnabled && config?.marketingEmailEnabled)
  const selectedAudienceCount =
    audience === 'active_users'
      ? audienceCounts.activeUsers
      : audience === 'newsletter_subscribers'
        ? audienceCounts.newsletterSubscribers
        : audienceCounts.allContacts

  const unsubscribedCounts = config?.unsubscribedCounts || DEFAULT_COUNTS
  const selectedUnsubscribedCount =
    audience === 'active_users'
      ? unsubscribedCounts.activeUsers
      : audience === 'newsletter_subscribers'
        ? unsubscribedCounts.newsletterSubscribers
        : unsubscribedCounts.allContacts

  const campaignTotal = campaignProgress ? campaignProgress.processed + campaignProgress.remaining : 0
  const campaignResumable = campaignProgress?.state === 'stopped' || campaignProgress?.state === 'halted'
  // The composer's campaign has been sent in full: sending again needs a new campaign id.
  const composerDone = campaignProgress?.campaignId === composerCampaignId && campaignProgress?.state === 'done'
  const breakdown = config?.audienceBreakdown
  const composerNote = composerDone
    ? 'This campaign has been sent in full and cannot be sent again. Start a new campaign to send another email; it goes to everyone in the audience again.'
    : campaignResumable
      ? 'A campaign stopped part-way. Resume it below to reach the rest of its audience. Leaving it and starting a new one sends to everyone again, including people who already got it.'
      : savedCampaign
        ? 'A campaign from an earlier visit stopped part-way. Resume or discard it below before sending another.'
        : null
  const sendBlocked =
    !serviceReady ||
    campaignLoading ||
    testLoading ||
    confirmOpen ||
    !composerCampaignId ||
    (!composerDone && !campaignResumable && (!canSend || Boolean(savedCampaign)))

  const countForAudience = (aud: MarketingAudience) =>
    aud === 'active_users'
      ? audienceCounts.activeUsers
      : aud === 'newsletter_subscribers'
        ? audienceCounts.newsletterSubscribers
        : audienceCounts.allContacts

  const filteredRecipients = useMemo(() => {
    const query = recipientSearch.trim().toLowerCase()
    if (!query) return recipientList
    return recipientList.filter(
      (r) => r.email.toLowerCase().includes(query) || (r.name || '').toLowerCase().includes(query)
    )
  }, [recipientList, recipientSearch])

  const copyEmails = useCallback(async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable')
      const text = recipientList.map((r) => r.email).join(', ')
      await navigator.clipboard.writeText(text)
      setRecipientError(null)
      setRecipientCopyMessage(`Copied ${recipientList.length.toLocaleString()} email addresses`)
    } catch (error) {
      setRecipientCopyMessage(null)
      setRecipientError(error instanceof Error ? error.message : 'Could not copy email addresses')
    }
  }, [recipientList])

  const hasPreviewContent = Boolean(subject || heading || body)

  const parsedLimit = recipientLimit.trim().length > 0 ? Number.parseInt(recipientLimit, 10) : undefined
  const expectedSendCount =
    parsedLimit && parsedLimit > 0 ? Math.min(selectedAudienceCount, parsedLimit) : selectedAudienceCount
  const confirmMatches = confirmValue.trim() === String(expectedSendCount) && expectedSendCount > 0

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-blue-600" />
              Marketing Email Controls
            </CardTitle>
            <CardDescription>
              Compose a campaign, send a test, then send to active users, newsletter subscribers, or both.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => loadConfig()} disabled={configLoading} aria-label="Refresh marketing configuration" title="Refresh marketing configuration">
            {configLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {configError && <div className="text-sm text-red-700 dark:text-red-300" role="alert">{configError}</div>}

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Email Service</div>
              <div className="mt-1">
                <Badge variant={config?.emailServiceEnabled ? 'default' : 'destructive'}>
                  {config?.emailServiceEnabled ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Marketing Emails</div>
              <div className="mt-1">
                <Badge variant={config?.marketingEmailEnabled ? 'default' : 'destructive'}>
                  {config?.marketingEmailEnabled ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">From Address</div>
              <div className="mt-1 text-sm font-medium">{config?.fromAddress || 'Not configured'}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Total Reach</div>
              <div className="mt-1 text-sm font-medium">{audienceCounts.allContacts.toLocaleString()} contacts</div>
            </div>
          </div>

          <div className="grid gap-2 md:grid-cols-3">
            <div className="rounded-md border p-3 text-sm">
              Active users: <span className="font-medium">{audienceCounts.activeUsers.toLocaleString()}</span>
            </div>
            <div className="rounded-md border p-3 text-sm">
              Newsletter subscribers:{' '}
              <span className="font-medium">{audienceCounts.newsletterSubscribers.toLocaleString()}</span>
            </div>
            <div className="rounded-md border p-3 text-sm">
              Deduplicated all contacts:{' '}
              <span className="font-medium">{audienceCounts.allContacts.toLocaleString()}</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            These counts are who a campaign can reach: unsubscribed and opted-out addresses are already taken off.
          </p>

          {breakdown ? (
            <div className="grid gap-4 md:grid-cols-2">
              <section aria-labelledby="marketing-newsletter-h" className="rounded-md border p-3 text-sm">
                <h3 id="marketing-newsletter-h" className="font-semibold">Newsletter sign-ups</h3>
                <dl className="mt-2 space-y-1">
                  {[
                    ['Subscribed (confirmed)', breakdown.newsletter.subscribed],
                    ['Waiting to confirm (double opt-in link still valid)', breakdown.newsletter.pendingConfirmation],
                    ['Never confirmed, link expired', breakdown.newsletter.pendingExpired],
                    ['Unsubscribed', breakdown.newsletter.unsubscribed],
                    ['Switched off without confirming', breakdown.newsletter.inactive],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                      <dt>{label}</dt>
                      <dd className="font-medium tabular-nums">{Number(value).toLocaleString()}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-muted-foreground">
                  Only confirmed subscribers are in the newsletter audience.
                </p>
              </section>
              <section aria-labelledby="marketing-accounts-h" className="rounded-md border p-3 text-sm">
                <h3 id="marketing-accounts-h" className="font-semibold">Accounts</h3>
                <dl className="mt-2 space-y-1">
                  {[
                    ['Active', breakdown.accounts.active],
                    ['Inactive (not in the Active users audience)', breakdown.accounts.inactive],
                    ['Opted out of marketing email', breakdown.accounts.optedOut],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                      <dt>{label}</dt>
                      <dd className="font-medium tabular-nums">{Number(value).toLocaleString()}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-muted-foreground">
                  {breakdown.suppressedAddresses.toLocaleString()}{' '}
                  {breakdown.suppressedAddresses === 1 ? 'address is' : 'addresses are'} on the do-not-send list
                  (unsubscribed sign-ups and opted-out accounts, each address counted once).
                </p>
              </section>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Review Recipients
          </CardTitle>
          <CardDescription>
            See exactly who will receive a campaign before you send. This is the real, deduplicated list of email addresses.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(['all_contacts', 'active_users', 'newsletter_subscribers'] as MarketingAudience[]).map((aud) => (
              <Button
                key={aud}
                type="button"
                variant={recipientAudience === aud ? 'default' : 'outline'}
                size="sm"
                onClick={() => loadRecipients(aud)}
                disabled={recipientLoading}
                aria-pressed={recipientAudience === aud}
              >
                {recipientLoading && recipientAudience === aud ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Users className="mr-2 h-4 w-4" />
                )}
                {AUDIENCE_LABELS[aud]} ({countForAudience(aud).toLocaleString()})
              </Button>
            ))}
          </div>

          {recipientError && <div className="text-sm text-red-700 dark:text-red-300" role="alert">{recipientError}</div>}
          {recipientCopyMessage && <div className="text-sm text-green-700 dark:text-green-300" role="status">{recipientCopyMessage}</div>}

          {recipientAudience && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm text-muted-foreground">
                  Showing <span className="font-medium text-foreground">{filteredRecipients.length.toLocaleString()}</span>{' '}
                  of <span className="font-medium text-foreground">{recipientList.length.toLocaleString()}</span> in{' '}
                  <span className="font-medium text-foreground">{AUDIENCE_LABELS[recipientAudience]}</span>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={copyEmails} disabled={recipientList.length === 0}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy all emails
                </Button>
              </div>

              <Label htmlFor="admin-recipient-search" className="sr-only">Search recipients by email or name</Label>
              <Input
                id="admin-recipient-search"
                placeholder="Search by email or name..."
                value={recipientSearch}
                onChange={(event) => setRecipientSearch(event.target.value)}
              />

              {/* tabIndex makes the scrolling list reachable by keyboard; relative keeps visually hidden text inside it. */}
              <div
                role="region"
                aria-label={`Recipients in ${AUDIENCE_LABELS[recipientAudience]}`}
                tabIndex={0}
                className="relative max-h-72 divide-y overflow-y-auto rounded-md border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {filteredRecipients.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">
                    {recipientList.length === 0 ? 'No recipients in this audience.' : 'No recipients match your search.'}
                  </div>
                ) : (
                  filteredRecipients.map((recipient, index) => (
                    <div key={recipient.email} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-8 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{index + 1}</span>
                        <span className="truncate font-mono text-xs sm:text-sm">{recipient.email}</span>
                      </div>
                      {recipient.name && (
                        <span className="shrink-0 truncate text-xs text-muted-foreground">{recipient.name}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-violet-600" />
              Ready-to-send Templates
            </CardTitle>
            <CardDescription>
              Click a template to load it into the composer. Edit any field before sending.
            </CardDescription>
          </div>
          {activeTemplateId && (
            <Button type="button" variant="ghost" size="sm" onClick={clearForm}>
              <Eraser className="mr-2 h-4 w-4" />
              Clear
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {MARKETING_EMAIL_TEMPLATES.map((template) => {
              const isActive = template.id === activeTemplateId
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => applyTemplate(template)}
                  className={`group flex h-full flex-col rounded-lg border p-4 text-left transition-colors hover:border-violet-400 hover:bg-violet-50/40 focus:outline-none focus:ring-2 focus:ring-violet-500 dark:hover:bg-violet-900/10 ${
                    isActive
                      ? 'border-violet-500 bg-violet-50 ring-1 ring-violet-500 dark:bg-violet-900/20'
                      : 'border-border bg-background'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold leading-tight">{template.name}</div>
                    <Badge variant={isActive ? 'default' : 'secondary'} className="shrink-0 text-[10px] uppercase tracking-wide">
                      {getMarketingCategoryLabel(template.category)}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {template.description}
                  </p>
                  <div className="mt-3 line-clamp-2 rounded-md bg-muted/60 px-2 py-1.5 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">Subject:</span> {template.subject}
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-emerald-600" />
            Compose Campaign
          </CardTitle>
          <CardDescription>
            Write plain text content (line breaks are preserved). Test before sending to an audience.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="marketing-subject">Subject</Label>
              <Input
                id="marketing-subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="New accessibility updates from Accessibility.build"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="marketing-preheader">Preheader (optional)</Label>
              <Input
                id="marketing-preheader"
                value={preheader}
                onChange={(event) => setPreheader(event.target.value)}
                placeholder="Short preview text shown in inboxes"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="marketing-heading">Heading (optional)</Label>
            <Input
              id="marketing-heading"
              value={heading}
              onChange={(event) => setHeading(event.target.value)}
              placeholder="Big heading in the email body"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="marketing-body">Body</Label>
            <Textarea
              id="marketing-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Write your campaign content here..."
              rows={10}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="marketing-cta-label">CTA Label (optional)</Label>
              <Input
                id="marketing-cta-label"
                value={ctaLabel}
                onChange={(event) => setCtaLabel(event.target.value)}
                placeholder="Read more"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="marketing-cta-url">CTA URL (optional)</Label>
              <Input
                id="marketing-cta-url"
                value={ctaUrl}
                onChange={(event) => setCtaUrl(event.target.value)}
                placeholder="https://accessibility.build/blog"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="marketing-reason">Reason / internal note</Label>
            <Textarea
              id="marketing-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why this campaign is being sent (stored in admin audit log)"
              rows={3}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="marketing-audience">Audience</Label>
              <select
                id="marketing-audience"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={audience}
                onChange={(event) => {
                  setAudience(event.target.value as MarketingAudience)
                  setConfirmOpen(false)
                  setConfirmValue('')
                }}
              >
                <option value="all_contacts">{AUDIENCE_LABELS.all_contacts}</option>
                <option value="active_users">{AUDIENCE_LABELS.active_users}</option>
                <option value="newsletter_subscribers">{AUDIENCE_LABELS.newsletter_subscribers}</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Eligible recipients in selected audience: {selectedAudienceCount.toLocaleString()}
                {selectedUnsubscribedCount > 0
                  ? `. ${selectedUnsubscribedCount.toLocaleString()} more unsubscribed and will not get it.`
                  : ''}
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="marketing-limit">Recipient limit (optional)</Label>
              <Input
                id="marketing-limit"
                inputMode="numeric"
                value={recipientLimit}
                onChange={(event) => {
                  setRecipientLimit(event.target.value.replace(/[^\d]/g, ''))
                  setConfirmOpen(false)
                  setConfirmValue('')
                }}
                placeholder="Leave blank to send to full audience"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="marketing-test-email">Test email</Label>
              <Input
                id="marketing-test-email"
                type="email"
                value={testEmail}
                onChange={(event) => setTestEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={sendTestEmail}
                disabled={!serviceReady || !canSend || !testEmail.trim() || testLoading || campaignLoading}
              >
                {testLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="mr-2 h-4 w-4" aria-hidden="true" />}
                Send Test
              </Button>
              {/* One button for send and start-again, so keyboard focus stays on it when it changes. */}
              <Button
                ref={sendButtonRef}
                type="button"
                aria-disabled={sendBlocked || undefined}
                aria-describedby={composerNote ? 'marketing-composer-note' : undefined}
                onClick={() => {
                  if (sendBlocked) return
                  if (composerDone || campaignResumable) {
                    startNewCampaign()
                    return
                  }
                  setSendError(null)
                  setConfirmValue('')
                  setConfirmOpen(true)
                }}
              >
                {campaignLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Megaphone className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                {composerDone
                  ? 'Start a new campaign'
                  : campaignResumable
                    ? 'Leave the stopped campaign and start a new one'
                    : 'Send Campaign'}
              </Button>
            </div>
          </div>
          {composerNote ? (
            <p id="marketing-composer-note" className="text-sm text-slate-700 dark:text-slate-300">
              {composerNote}
            </p>
          ) : null}

          {confirmOpen && (
            <div className="space-y-3 rounded-md border-2 border-amber-400 bg-amber-50 p-4 dark:border-amber-600 dark:bg-amber-900/20">
              <div className="font-semibold text-amber-900 dark:text-amber-200">Confirm campaign send</div>
              <div id="marketing-confirm-statement" className="text-sm text-amber-900 dark:text-amber-200">
                You are about to send this campaign to{' '}
                <strong>{expectedSendCount.toLocaleString()}</strong> recipient{expectedSendCount === 1 ? '' : 's'} in{' '}
                <strong>{AUDIENCE_LABELS[audience]}</strong>. It cannot be recalled once sent. People who unsubscribed
                are left out. If the list changes before the first batch, nothing is sent and you are asked to confirm
                again.
              </div>
              <Label htmlFor="marketing-confirm-count" className="text-amber-900 dark:text-amber-200">
                Type {expectedSendCount} to confirm the number of recipients
              </Label>
              <Input
                id="marketing-confirm-count"
                inputMode="numeric"
                autoComplete="off"
                value={confirmValue}
                onChange={(event) => setConfirmValue(event.target.value.replace(/[^\d]/g, ''))}
                aria-describedby="marketing-confirm-statement"
                className="max-w-xs border-amber-500 bg-white text-slate-950 dark:border-amber-600 dark:bg-slate-950 dark:text-white"
                autoFocus
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setConfirmOpen(false)
                    setConfirmValue('')
                    requestAnimationFrame(() => sendButtonRef.current?.focus())
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="bg-red-700 text-white hover:bg-red-800"
                  disabled={!confirmMatches || campaignLoading}
                  onClick={() => {
                    setConfirmOpen(false)
                    setConfirmValue('')
                    void sendCampaign(expectedSendCount)
                    requestAnimationFrame(() => sendButtonRef.current?.focus())
                  }}
                >
                  {campaignLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Megaphone className="mr-2 h-4 w-4" aria-hidden="true" />}
                  Confirm &amp; send to {expectedSendCount.toLocaleString()}
                </Button>
              </div>
            </div>
          )}

          <div className="text-xs text-muted-foreground">
            Minimums: subject (3 chars), body (10 chars), reason (8 chars). CTA label and URL must be provided together.
          </div>
          {!serviceReady && (
            <div className="text-sm text-amber-700 dark:text-amber-300">
              Enable both email service and marketing emails to send test or campaign messages.
            </div>
          )}

          {savedCampaign && !campaignProgress && (
            <div className="space-y-3 rounded-md border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-600 dark:bg-amber-900/20 dark:text-amber-200">
              <div className="font-semibold">A campaign stopped before it finished</div>
              <p>
                &ldquo;{savedCampaign.progress.subject}&rdquo; to {AUDIENCE_LABELS[savedCampaign.progress.audience]}:{' '}
                {savedCampaign.progress.sent.toLocaleString()} sent, {savedCampaign.progress.remaining.toLocaleString()}{' '}
                still to go. Last batch finished {new Date(savedCampaign.savedAt).toLocaleString()}.
              </p>
              <p>
                Resuming carries on after the last completed batch with the same content. Nobody who already has the
                email gets it again. Discarding forgets it in this browser: the rest of its audience never gets it, and
                a new campaign with the same content would reach everyone again.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => resumeSavedCampaign(savedCampaign)}
                  disabled={!serviceReady || campaignLoading || testLoading}
                >
                  <Megaphone className="mr-2 h-4 w-4" />
                  Resume this campaign
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={discardSavedCampaign} disabled={campaignLoading}>
                  Discard it
                </Button>
              </div>
            </div>
          )}

          {campaignProgress && (
            <div className="space-y-3 rounded-md border p-4 text-sm">
              <div className="font-semibold">
                {campaignProgress.state === 'done'
                  ? 'Campaign finished'
                  : campaignProgress.state === 'halted'
                    ? 'Campaign paused by the email service'
                    : campaignProgress.state === 'stopped'
                      ? 'Campaign stopped'
                      : stopPending
                        ? 'Stopping after this batch'
                        : 'Sending campaign'}
              </div>
              <div>
                <Label htmlFor="marketing-campaign-progress">
                  {campaignProgress.processed.toLocaleString()} of {campaignTotal.toLocaleString()} recipients processed
                </Label>
                <progress
                  id="marketing-campaign-progress"
                  className="mt-2 block h-2 w-full"
                  max={Math.max(campaignTotal, 1)}
                  value={campaignProgress.processed}
                />
              </div>
              {/* Updated once per batch, so a screen reader hears steady progress without a stream of noise. */}
              <p role="status">
                {campaignProgress.sent.toLocaleString()} sent, {campaignProgress.skipped.toLocaleString()} skipped
                (unsubscribed or not deliverable), {campaignProgress.failed.toLocaleString()} failed,{' '}
                {campaignProgress.remaining.toLocaleString()} still to go.
              </p>
              {campaignProgress.note && <p className="text-amber-800 dark:text-amber-300">{campaignProgress.note}</p>}
              {/* One button for stop and resume, so keyboard focus stays on it when the campaign changes state. */}
              {(campaignProgress.state === 'sending' || campaignResumable) && (
                <Button
                  type="button"
                  variant={campaignResumable ? 'default' : 'outline'}
                  size="sm"
                  onClick={campaignResumable ? resumeCampaign : requestStop}
                  aria-disabled={!campaignResumable && stopPending ? true : undefined}
                  disabled={campaignResumable && (!serviceReady || campaignLoading || testLoading)}
                >
                  {campaignResumable
                    ? `Resume (${campaignProgress.remaining.toLocaleString()} to go)`
                    : stopPending
                      ? 'Stopping after this batch'
                      : 'Stop after this batch'}
                </Button>
              )}
            </div>
          )}

          {sendError && <div className="text-sm text-red-700 dark:text-red-300" role="alert">{sendError}</div>}
          {testSuccessMessage && (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300" role="status">
              {testSuccessMessage}
            </div>
          )}

          {campaignSummary && (
            <div className="space-y-3 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
              <div className="font-medium">Campaign sent</div>
              <div>Audience: {AUDIENCE_LABELS[campaignSummary.audience]}</div>
              <div>Requested recipients: {campaignSummary.requestedRecipients.toLocaleString()}</div>
              <div>Processed recipients: {campaignSummary.processedRecipients.toLocaleString()}</div>
              <div>Successfully sent: {campaignSummary.sent.toLocaleString()}</div>
              <div>Failed sends: {campaignSummary.failed.toLocaleString()}</div>
            </div>
          )}

          {campaignFailedRecipients.length > 0 && (
            <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
              <div className="font-medium">Failed recipients (showing up to 50)</div>
              <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                {campaignFailedRecipients.map((failure) => (
                  <div key={failure.email} className="rounded border border-amber-200 bg-white/60 p-2 text-xs dark:border-amber-700 dark:bg-black/20">
                    <div className="font-medium">{failure.email}</div>
                    <div>{failure.error}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-amber-600" />
            Email Preview
          </CardTitle>
          <CardDescription>
            An approximate preview of what recipients will see. For the exact rendering, send a test to your own inbox.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {hasPreviewContent ? (
            <div className="mx-auto max-w-xl overflow-hidden rounded-lg border shadow-sm">
              {/* Inbox header */}
              <div className="border-b bg-slate-50 px-4 py-3">
                <div className="text-xs text-slate-600">From: {config?.fromAddress || 'Accessibility.build'}</div>
                <div className="mt-1 font-semibold text-slate-900">{subject || '(no subject)'}</div>
                {preheader && <div className="truncate text-xs text-slate-600">{preheader}</div>}
              </div>
              {/* Email body (kept light like a real email) */}
              <div className="bg-white px-6 py-6">
                {heading && <h2 className="mb-4 text-xl font-bold text-slate-900">{heading}</h2>}
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {body || 'Your campaign content will appear here.'}
                </div>
                {ctaLabel && ctaUrl && (
                  <div className="mt-6">
                    <span className="inline-block rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
                      {ctaLabel}
                    </span>
                  </div>
                )}
              </div>
              <div className="border-t bg-slate-50 px-6 py-3 text-center text-[11px] text-slate-600">
                You are getting this email because you subscribed to Accessibility.build email updates or have an
                account. The real email ends with each recipient&apos;s own unsubscribe link and the postal address.
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              Compose a message or load a template above to see the preview.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
