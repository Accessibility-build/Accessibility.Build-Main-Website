import "server-only"
import { and, desc, eq, ilike, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { prospects, type Prospect, type ProspectFinding } from "@/lib/db/schema"
import {
  addEnquiry,
  buildEnquiry,
  composeNotes,
  flagInboundEnquiry,
  isRepeatEnquiry,
  splitNotes,
  type InboundEnquiry,
} from "./pipeline"
import { isDomainKey, websiteHost } from "./links"
import { likeContains } from "./queue-sql"

// The one place an inbound enquiry is written to `prospects`. The contact form,
// the free-scan unlock, the Curb lead form and onboarding all come through here.
//
// A company that is already in the list (often as an outbound prospect with
// research and a drafted email) keeps every research column. It gains the
// enquiry as structured context, a dated line in the notes, and the inbound
// flag, which puts it at the top of "Inbound, not answered" until its status
// changes or the enquiry is marked as answered.

export type InboundLead = {
  /** The company key: a domain, or the address itself for free mail. */
  key: string
  website: string | null
  email: string
  /** Short legal note on why this address may be written to. Used for a new row only. */
  sendability: string
  /** Where the address came from. */
  addressSource: string
  /** The paragraph a new row opens with. */
  evidence: string
  /** One dated, readable line for the notes. */
  note: string
  score: number
  /** What the enquiry said, as fields. `at` defaults to now. */
  enquiry: Omit<InboundEnquiry, "at"> & { at?: Date | string }
  /** Scan findings, written to a new row, or to an existing one that has none. */
  findings?: ProspectFinding[]
  scannedAt?: Date | null
  /**
   * Raise the "new inbound enquiry" flag. Defaults to true for everything except
   * a signed-in scan, which is on file as a signal but is not somebody asking:
   * the owner auditing a prospect's site while signed in must not flag it.
   */
  flag?: boolean
}

/**
 * The row an enquiry belongs to. Inbound rows are keyed by domain, but outbound
 * prospects are keyed by company name ("White Stuff") with the domain only in
 * `website`, so the key alone would miss exactly the rows that matter most.
 */
async function findExisting(key: string): Promise<Prospect | null> {
  const [byKey] = await db.select().from(prospects).where(eq(prospects.company, key)).limit(1)
  if (byKey) return byKey
  if (!isDomainKey(key)) return null

  // A loose match in SQL, then an exact host comparison here.
  const candidates = await db
    .select()
    .from(prospects)
    .where(ilike(prospects.website, likeContains(key)))
    .orderBy(desc(prospects.updatedAt))
    .limit(25)
  return candidates.find((candidate) => websiteHost(candidate.website) === key.toLowerCase()) ?? null
}

/** Attempts before giving up when the row keeps changing underneath (another enquiry or an admin edit). */
const WRITE_ATTEMPTS = 3

export async function recordInboundEnquiry(lead: InboundLead): Promise<{ id: string | null; existing: boolean }> {
  const now = new Date()
  const enquiry = buildEnquiry({ ...lead.enquiry, at: lead.enquiry.at ?? now, email: lead.enquiry.email ?? lead.email })
  const raiseFlag = lead.flag ?? enquiry.source !== "signed_in_scan"

  // Read, change and write the notes only if nobody else wrote them in between, so two
  // enquiries arriving together (or an enquiry and an admin save) cannot drop one another.
  for (let attempt = 1; attempt <= WRITE_ATTEMPTS; attempt += 1) {
    const existing = await findExisting(lead.key)

    if (existing) {
      const { text, meta } = splitNotes(existing.notes)
      // The same person unlocking the same scan twice is one enquiry, not two.
      if (isRepeatEnquiry(meta, enquiry)) return { id: existing.id, existing: true }

      const hasFindings = Array.isArray(existing.findings) && existing.findings.length > 0
      // An address is only filled in when its owner offered it. An account email
      // from a scan or an onboarding goal is not an invitation to write.
      const fillAddress = !existing.emailAddress && enquiry.askedForContact
      const [updated] = await db
        .update(prospects)
        .set({
          notes: composeNotes(
            text ? `${text}\n${lead.note}` : lead.note,
            raiseFlag ? flagInboundEnquiry(meta, enquiry) : addEnquiry(meta, enquiry),
          ),
          ...(fillAddress ? { emailAddress: lead.email, addressSource: lead.addressSource } : {}),
          ...(!hasFindings && lead.findings && lead.findings.length > 0
            ? { findings: lead.findings, scannedAt: lead.scannedAt ?? existing.scannedAt }
            : {}),
          updatedAt: now,
        })
        .where(and(eq(prospects.id, existing.id), sql`${prospects.notes} is not distinct from ${existing.notes}`))
        .returning({ id: prospects.id })
      if (updated) return { id: updated.id, existing: true }
      continue
    }

    // `company` is unique: if the same company is being added by a second request right now,
    // nothing is inserted here and the next pass records the enquiry on that row instead.
    const [created] = await db
      .insert(prospects)
      .values({
        company: lead.key,
        website: lead.website,
        tier: "inbound",
        sendability: lead.sendability,
        emailAddress: lead.email,
        addressSource: lead.addressSource,
        ...(lead.findings ? { findings: lead.findings } : {}),
        evidence: lead.evidence,
        score: Math.max(0, Math.min(100, Math.round(lead.score))),
        status: "new",
        notes: composeNotes(lead.note, raiseFlag ? flagInboundEnquiry({}, enquiry) : addEnquiry({}, enquiry)),
        ...(lead.scannedAt ? { scannedAt: lead.scannedAt } : {}),
      })
      .onConflictDoNothing({ target: prospects.company })
      .returning({ id: prospects.id })
    if (created) return { id: created.id, existing: false }
  }

  throw new Error(`The enquiry for ${lead.key} could not be saved: the prospect kept changing while it was written.`)
}
