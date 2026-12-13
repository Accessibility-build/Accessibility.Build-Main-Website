import { NextRequest, NextResponse, after } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { logAdminAction } from '@/lib/admin-utils'
import { db } from '@/lib/db'
import { PROSPECT_STATUSES, prospects, type Prospect, type ProspectStatus } from '@/lib/db/schema'
import { serializeProspect } from '@/lib/prospects'
import {
  PIPELINE_ACTIONS,
  applyPipelineAction,
  applyStatusChange,
  composeNotes,
  isPipelineAction,
  isProspectStatus,
  splitNotes,
  type PipelineAction,
  type PipelineResult,
  type PipelineState,
} from '@/lib/prospects/pipeline'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_NOTES_LENGTH = 5000
const WRITE_ATTEMPTS = 3

/**
 * Update what the operator owns: pipeline status, personal notes, and the
 * one-press outcomes after a send (`action`: replied, follow-up,
 * not-interested, answered). Research fields are owned by
 * scripts/seed-prospects.mjs and are not editable here, so a re-seed and a
 * manual edit can never fight each other.
 *
 * Two things happen beyond the plain update (lib/prospects/pipeline.ts):
 *  - Setting the status to Sent by hand stamps `sent_at` when it is empty, so
 *    the double-send check in the send route has something to fire on.
 *  - Any change of status takes down an open inbound enquiry flag.
 * The pipeline state stored beside the notes is carried across every save.
 *
 * A notes edit may carry `notesBase`, the text the editor was opened with; if
 * the stored text has moved on since, nothing is written and the answer is 409
 * NOTES_CHANGED. Every change is recorded with logAdminAction.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdminApi()

    const { id } = await params

    if (!UUID_PATTERN.test(id)) {
      return NextResponse.json({ error: 'Invalid prospect id' }, { status: 400 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Request body must be JSON' }, { status: 400 })
    }

    const input = (body ?? {}) as { status?: unknown; notes?: unknown; notesBase?: unknown; action?: unknown }
    const notes = input.notes

    let status: ProspectStatus | undefined
    if (input.status !== undefined) {
      if (!isProspectStatus(input.status)) {
        return NextResponse.json(
          { error: `status must be one of: ${PROSPECT_STATUSES.join(', ')}` },
          { status: 400 },
        )
      }
      status = input.status
    }

    let action: PipelineAction | undefined
    if (input.action !== undefined) {
      if (!isPipelineAction(input.action)) {
        return NextResponse.json(
          { error: `action must be one of: ${PIPELINE_ACTIONS.join(', ')}` },
          { status: 400 },
        )
      }
      action = input.action
    }

    if (status !== undefined && action !== undefined) {
      return NextResponse.json({ error: 'Send either status or action, not both' }, { status: 400 })
    }

    let nextNotes: string | undefined
    if (notes !== undefined) {
      if (notes !== null && typeof notes !== 'string') {
        return NextResponse.json({ error: 'notes must be a string or null' }, { status: 400 })
      }
      nextNotes = typeof notes === 'string' ? notes.trim() : ''
      if (nextNotes.length > MAX_NOTES_LENGTH) {
        return NextResponse.json(
          { error: `notes must be ${MAX_NOTES_LENGTH} characters or fewer` },
          { status: 400 },
        )
      }
    }

    if (status === undefined && action === undefined && nextNotes === undefined) {
      return NextResponse.json({ error: 'Nothing to update: send status, action or notes' }, { status: 400 })
    }

    // The notes the editor started from. When they no longer match what is stored (an inbound
    // enquiry adds a dated line, or another tab saved), the edit is refused rather than written
    // over the newer text.
    const notesBase = typeof input.notesBase === 'string' ? input.notesBase.trim() : null

    const now = new Date()
    let record: Prospect | null = null
    let updated: Prospect | null = null
    let text = ''
    let outcome: PipelineResult | null = null

    // Read, decide and write only if the row did not change in between; otherwise decide again
    // from the fresh row, so an enquiry arriving at the same moment is never lost.
    for (let attempt = 1; attempt <= WRITE_ATTEMPTS && !updated; attempt += 1) {
      const [current] = await db.select().from(prospects).where(eq(prospects.id, id)).limit(1)
      if (!current) {
        return NextResponse.json({ error: 'Prospect not found' }, { status: 404 })
      }
      record = current

      const split = splitNotes(current.notes)
      text = split.text
      if (nextNotes !== undefined && notesBase !== null && notesBase !== text) {
        return NextResponse.json(
          {
            error:
              'The notes changed after you opened this prospect (a new enquiry adds a line to them). Nothing was saved. Reload the page, then make your edit again.',
            code: 'NOTES_CHANGED',
          },
          { status: 409 },
        )
      }

      const state: PipelineState = { tier: current.tier, status: current.status, sentAt: current.sentAt, meta: split.meta }
      outcome = null
      if (action !== undefined) outcome = applyPipelineAction(state, action, now)
      else if (status !== undefined) outcome = applyStatusChange(state, status, now)

      if (outcome && !outcome.ok) {
        return NextResponse.json({ error: outcome.error }, { status: 409 })
      }

      const [written] = await db
        .update(prospects)
        .set({
          status: outcome?.ok ? outcome.status : current.status,
          sentAt: outcome?.ok ? outcome.sentAt : current.sentAt,
          notes: composeNotes(nextNotes !== undefined ? nextNotes : text, outcome?.ok ? outcome.meta : split.meta),
          updatedAt: now,
        })
        .where(
          and(
            eq(prospects.id, id),
            eq(prospects.status, current.status),
            sql`${prospects.notes} is not distinct from ${current.notes}`,
          ),
        )
        .returning()
      updated = written ?? null
    }

    if (!record || !updated) {
      return NextResponse.json(
        { error: 'This prospect kept changing while it was being saved. Reload the page and try again.' },
        { status: 409 },
      )
    }

    const before = record
    const saved = updated
    const textBefore = text
    const notesChanged = nextNotes !== undefined && nextNotes !== textBefore
    const summary = outcome?.ok ? outcome.summary : notesChanged ? 'Notes saved.' : 'Nothing changed.'
    const adminId = admin.id
    after(async () => {
      if (saved.status !== before.status || action !== undefined) {
        await logAdminAction(adminId, 'prospect_status_changed', {
          prospectId: before.id,
          company: before.company,
          from: before.status,
          to: saved.status,
          via: action ?? 'status list',
          summary,
          sentAtStamped: !before.sentAt && Boolean(saved.sentAt),
        })
      }
      if (notesChanged) {
        await logAdminAction(adminId, 'prospect_notes_edited', {
          prospectId: before.id,
          company: before.company,
          lengthBefore: textBefore.length,
          lengthAfter: (nextNotes ?? '').length,
        })
      }
    })

    return NextResponse.json({ success: true, summary, prospect: serializeProspect(saved, now) })
  } catch (error) {
    console.error('Admin prospect update error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to update prospect' }, { status: 500 })
  }
}
