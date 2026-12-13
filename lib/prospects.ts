import type { Prospect } from '@/lib/db/schema'
import type { ProspectRecord } from '@/components/admin/prospect-ui'
import { pipelineView, splitNotes } from '@/lib/prospects/pipeline'

/**
 * What the prospect statuses mean for sending. A stop status refuses the
 * outreach email outright (see lib/prospects/send-guards.ts):
 *  - replied: the conversation has moved to the inbox.
 *  - won: already a client.
 *  - dead: not interested, bounced, or asked not to be contacted.
 * `new` and `sent` can still be written to; a second email to a `sent` prospect
 * needs an explicit confirmation.
 */
export {
  PROSPECT_STATUS_VALUES,
  PROSPECT_STOP_STATUSES,
  STOP_STATUS_REASONS,
  isStopStatus,
} from '@/lib/prospects/pipeline'

/**
 * Flatten a prospect row into the plain, JSON-safe shape the admin client
 * components expect. Dates become ISO strings so nothing depends on the RSC
 * payload rehydrating a Date, and `findings` is normalised to an array.
 *
 * `notes` holds two things in the database: what the operator typed, and one
 * machine-readable line of pipeline state (lib/prospects/pipeline.ts). They are
 * separated here, so the notes box never shows the second and a save can never
 * lose it.
 */
export function serializeProspect(row: Prospect, now: Date = new Date()): ProspectRecord {
  const { text, meta } = splitNotes(row.notes)

  return {
    id: row.id,
    company: row.company,
    website: row.website,
    country: row.country,
    sector: row.sector,
    tier: row.tier,
    sendability: row.sendability,
    emailAddress: row.emailAddress,
    addressSource: row.addressSource,
    contactRole: row.contactRole,
    overlay: row.overlay,
    hasStatement: row.hasStatement,
    statementNote: row.statementNote,
    findings: Array.isArray(row.findings) ? row.findings : null,
    evidence: row.evidence,
    subject: row.subject,
    emailBody: row.emailBody,
    caution: row.caution,
    score: row.score,
    status: row.status,
    notes: text || null,
    scannedAt: row.scannedAt ? row.scannedAt.toISOString() : null,
    sentAt: row.sentAt ? row.sentAt.toISOString() : null,
    resendId: row.resendId ?? null,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
    pipeline: pipelineView(
      { tier: row.tier, status: row.status, sentAt: row.sentAt, updatedAt: row.updatedAt, meta },
      now,
    ),
  }
}
