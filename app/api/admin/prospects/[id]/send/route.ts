import { NextRequest, NextResponse, after } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { logAdminAction } from '@/lib/admin-utils'
import { db } from '@/lib/db'
import { prospects } from '@/lib/db/schema'
import { serializeProspect } from '@/lib/prospects'
import { composeNotes, recordSend, splitNotes } from '@/lib/prospects/pipeline'
import { outreachSendsInWindow } from '@/lib/prospects/queries'
import {
  OUTREACH_CAP_WINDOW_HOURS,
  decideProspectSend,
  isSendableAddress,
  outreachDailyCap,
} from '@/lib/prospects/send-guards'
import { sendProspectOutreachEmail } from '@/lib/email/service'
import { isEmailServiceEnabled } from '@/lib/email/resend'
import { isMarketingSuppressed } from '@/lib/email/unsubscribe'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_SUBJECT_LENGTH = 300
const MAX_BODY_LENGTH = 20000

/** Whether the address is on the unsubscribe list. Null when the list cannot be read, which refuses the send. */
async function readSuppression(address: string): Promise<boolean | null> {
  try {
    return await isMarketingSuppressed(address)
  } catch (error) {
    console.error('Admin prospect send: unsubscribe list could not be read:', error instanceof Error ? error.message : error)
    return null
  }
}

/**
 * Send the outreach email for a single prospect. This is the only place in the
 * app that sends a prospect a message, and it only ever fires on an explicit
 * operator POST.
 *
 * A real send is refused, with the reason, when (lib/prospects/send-guards.ts):
 * there is no address; the tier is LinkedIn only or hold; the status means stop
 * (replied, won, dead); the address has unsubscribed or opted out of marketing,
 * or that list cannot be read; the prospect has a caution note and the request
 * does not carry `acknowledgeCaution`; it was already sent and the request does
 * not carry `confirmResend`; or the daily cap is used up.
 *
 * On success the row keeps the subject and body that actually went out.
 * `test: true` sends the draft to the signed-in admin instead and never
 * changes the row.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdminApi()
    // The primary address is the one that proved admin access (lib/admin-auth.ts).
    const adminEmail =
      (
        admin.emailAddresses?.find((address) => address.id === admin.primaryEmailAddressId) ??
        admin.emailAddresses?.[0]
      )?.emailAddress?.trim() || null

    const { id } = await params
    if (!UUID_PATTERN.test(id)) {
      return NextResponse.json({ error: 'Invalid prospect id' }, { status: 400 })
    }

    if (!isEmailServiceEnabled()) {
      return NextResponse.json(
        { error: 'Email sending is not configured. Set RESEND_API_KEY and RESEND_FROM_ADDRESS, then redeploy.' },
        { status: 503 },
      )
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      body = {}
    }

    const {
      subject: subjectInput,
      body: bodyInput,
      test: testInput,
      confirmResend,
      acknowledgeCaution,
      includeOptOut,
    } = (body ?? {}) as {
      subject?: unknown
      body?: unknown
      test?: unknown
      confirmResend?: unknown
      acknowledgeCaution?: unknown
      includeOptOut?: unknown
    }

    const isTest = testInput === true

    const [record] = await db.select().from(prospects).where(eq(prospects.id, id)).limit(1)
    if (!record) {
      return NextResponse.json({ error: 'Prospect not found' }, { status: 404 })
    }

    // Resolve subject and body: prefer what the operator edited in the UI,
    // fall back to the stored draft.
    const subject = (typeof subjectInput === 'string' ? subjectInput : record.subject ?? '').trim()
    const emailBody = (typeof bodyInput === 'string' ? bodyInput : record.emailBody ?? '').trim()

    if (!subject) {
      return NextResponse.json({ error: 'A subject line is required before sending.' }, { status: 400 })
    }
    if (!emailBody) {
      return NextResponse.json({ error: 'The email body is empty.' }, { status: 400 })
    }
    if (subject.length > MAX_SUBJECT_LENGTH) {
      return NextResponse.json({ error: `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer.` }, { status: 400 })
    }
    if (emailBody.length > MAX_BODY_LENGTH) {
      return NextResponse.json({ error: `Body must be ${MAX_BODY_LENGTH} characters or fewer.` }, { status: 400 })
    }

    // Choose recipient. A test goes to the admin; a real send goes to the
    // prospect's verified published address, and only once every guard agrees.
    const cap = outreachDailyCap(process.env)
    let recipient: string
    let isResend = false
    let sentInWindow = 0

    if (isTest) {
      if (!adminEmail || !isSendableAddress(adminEmail)) {
        return NextResponse.json(
          { error: 'Could not determine your own email address for the test send.' },
          { status: 400 },
        )
      }
      recipient = adminEmail
    } else {
      const address = record.emailAddress?.trim() ?? ''
      const requestedAt = new Date()
      // The two lookups are only worth making for an address that could be sent to.
      let suppressed: boolean | null = false
      let sendWindow: { count: number; oldest: Date | null } = { count: 0, oldest: null }
      if (isSendableAddress(address)) {
        ;[suppressed, sendWindow] = await Promise.all([readSuppression(address), outreachSendsInWindow(requestedAt)])
      }

      const decision = decideProspectSend({
        isTest: false,
        emailAddress: address,
        tier: record.tier,
        status: record.status,
        caution: record.caution,
        cautionAcknowledged: acknowledgeCaution === true,
        sentAt: record.sentAt,
        confirmResend: confirmResend === true,
        suppressed,
        sentInWindow: sendWindow.count,
        oldestInWindow: sendWindow.oldest,
        cap,
        now: requestedAt,
      })

      if (!decision.ok) {
        return NextResponse.json(
          {
            error: decision.message,
            code: decision.code,
            ...(decision.sentAt ? { sentAt: decision.sentAt } : {}),
            ...(decision.retryAt ? { retryAt: decision.retryAt } : {}),
            ...(decision.code === 'DAILY_CAP' ? { sentInWindow: sendWindow.count, cap } : {}),
          },
          { status: decision.httpStatus },
        )
      }

      recipient = address
      isResend = decision.isResend
      // The cap counts prospects by their latest send, so a second email to one
      // already inside the window does not use another place. A mark made by
      // hand was never counted (lib/prospects/queue-sql.ts, sentInWindowSql).
      const alreadyCounted =
        record.sentAt !== null &&
        !splitNotes(record.notes).meta.sentByHand &&
        record.sentAt.getTime() > requestedAt.getTime() - OUTREACH_CAP_WINDOW_HOURS * 3_600_000
      sentInWindow = sendWindow.count + (alreadyCounted ? 0 : 1)
    }

    const result = await sendProspectOutreachEmail({
      prospectId: record.id,
      to: recipient,
      subject,
      body: emailBody,
      replyTo: adminEmail ?? undefined,
      includeOptOut: includeOptOut !== false,
      test: isTest,
      idempotencySuffix: isTest ? `test_${Date.now()}` : isResend ? `resend_${Date.now()}` : undefined,
    })

    if (!result.success) {
      // The sender checks the unsubscribe list again; say so plainly if it is what stopped the email.
      if (result.errorCode === 'suppressed') {
        return NextResponse.json(
          { error: 'This address has unsubscribed or opted out of marketing email, so nothing was sent.', code: 'SUPPRESSED' },
          { status: 422 },
        )
      }
      if (result.errorCode === 'suppression_check_failed') {
        return NextResponse.json(
          { error: 'The unsubscribe list could not be checked, so nothing was sent. Try again in a moment.', code: 'SUPPRESSION_UNKNOWN' },
          { status: 503 },
        )
      }
      return NextResponse.json({ error: result.error ?? 'The email provider rejected the send.' }, { status: 502 })
    }

    // A test never changes the pipeline.
    if (isTest) {
      after(() =>
        logAdminAction(admin.id, 'prospect_test_email_sent', {
          prospectId: record.id,
          company: record.company,
          to: recipient,
          resendId: result.resendId ?? null,
        }),
      )
      return NextResponse.json({ success: true, test: true, resendId: result.resendId ?? null, to: recipient })
    }

    const now = new Date()
    const edited = subject !== (record.subject ?? '').trim() || emailBody !== (record.emailBody ?? '').trim()

    // The email has gone. From here nothing may turn that into an error: if the
    // row cannot be updated the operator is told to mark it by hand.
    let updated: typeof record | null = null
    let warning: string | null = null
    try {
      // Notes are read again, and written only if they did not change in between, so an
      // enquiry that arrived while the email was being sent is not overwritten.
      for (let attempt = 1; attempt <= 3 && !updated; attempt += 1) {
        const [fresh] = await db
          .select({ notes: prospects.notes })
          .from(prospects)
          .where(eq(prospects.id, record.id))
          .limit(1)
        if (!fresh) break
        const { text, meta } = splitNotes(fresh.notes)

        const rows = await db
          .update(prospects)
          .set({
            status: 'sent',
            sentAt: now,
            resendId: result.resendId ?? null,
            // What the person actually received, not the draft it started from.
            subject,
            emailBody,
            notes: composeNotes(text, recordSend(meta, now)),
            updatedAt: now,
          })
          .where(and(eq(prospects.id, record.id), sql`${prospects.notes} is not distinct from ${fresh.notes}`))
          .returning()
        updated = rows[0] ?? null
      }
    } catch (error) {
      console.error('Admin prospect send: email sent but the row was not updated:', error)
    }
    if (!updated) {
      warning =
        'The email was sent, but the prospect record could not be updated. Set its status to Sent by hand so it is not emailed twice.'
    }

    after(() =>
      logAdminAction(admin.id, 'prospect_email_sent', {
        prospectId: record.id,
        company: record.company,
        to: recipient,
        resendId: result.resendId ?? null,
        subject,
        bodyLength: emailBody.length,
        editedBeforeSending: edited,
        optOutLine: includeOptOut !== false,
        resend: isResend,
        cautionAcknowledged: Boolean(record.caution && record.caution.trim()),
        statusBefore: record.status,
        recorded: Boolean(updated),
      }),
    )

    return NextResponse.json({
      success: true,
      test: false,
      resendId: result.resendId ?? null,
      to: recipient,
      prospect: updated ? serializeProspect(updated, now) : null,
      sentInWindow,
      cap,
      ...(warning ? { warning } : {}),
    })
  } catch (error) {
    console.error('Admin prospect send error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to send the email.' }, { status: 500 })
  }
}
