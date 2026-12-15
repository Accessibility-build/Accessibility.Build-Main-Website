import "server-only"
import { desc, eq, or, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { prospects, type Prospect, type ProspectFinding } from "@/lib/db/schema"
import {
  INBOUND_SOURCE_LABELS,
  isInboundOpen,
  splitNotes,
  type InboundEnquiry,
} from "@/lib/prospects/pipeline"
import type { ContactState } from "./states"

// The admin Contact section: people who reached out (contact form, free scan unlock, Curb lead
// form, onboarding). They are stored in `prospects` (tier "inbound") by recordInboundEnquiry in
// lib/prospects/inbound.ts, beside the researched outreach prospects, which the admin no longer
// shows. A researched company that later writes in also appears here, through the enquiry
// recorded in its notes.

/** A recorded enquiry in the pipeline line of the notes (see lib/prospects/pipeline.ts). */
const ENQUIRY_NOTES_PATTERN = '(^|\\n)@@prospect-meta [^\\n]*"enquiries":\\['

function contactWhere() {
  return or(eq(prospects.tier, "inbound"), sql`coalesce(${prospects.notes} ~ ${ENQUIRY_NOTES_PATTERN}::text, false)`)
}

export { CONTACT_STATE_LABELS, type ContactState } from "./states"

export type ContactRow = {
  id: string
  /** The stored key: a domain, or the address itself for free mail. */
  label: string
  website: string | null
  email: string | null
  name: string | null
  organisation: string | null
  source: string
  /** The latest enquiry's words, or the row's opening paragraph for older rows. */
  snippet: string | null
  legalDeadline: boolean
  enquiryCount: number
  /** ISO time of the latest enquiry, or when the row was created. */
  receivedAt: string
  state: ContactState
}

export type ContactRecord = ContactRow & {
  tier: string | null
  status: string
  /** What the operator typed in the notes, without the pipeline line. */
  notes: string
  /** Newest first. */
  enquiries: InboundEnquiry[]
  evidence: string | null
  findings: ProspectFinding[]
  scannedAt: string | null
  createdAt: string
  answeredOn: string | null
  closedOn: string | null
}

function stateOf(row: Prospect, open: boolean): ContactState {
  if (open) return "needs-reply"
  if (row.status === "won") return "client"
  if (row.status === "dead") return "closed"
  return "answered"
}

/** Older rows have no structured enquiry; their address note says where the address came from. */
function sourceFromAddressNote(note: string | null): string {
  const value = (note ?? "").toLowerCase()
  if (value.includes("free scan")) return INBOUND_SOURCE_LABELS.scan_unlock
  if (value.includes("curb") || value.includes("assistant")) return INBOUND_SOURCE_LABELS.assistant
  if (value.includes("contact")) return INBOUND_SOURCE_LABELS.contact_form
  if (value.includes("onboarding")) return INBOUND_SOURCE_LABELS.onboarding
  return "Inbound"
}

function shorten(text: string | null | undefined, max = 180): string | null {
  const value = (text ?? "").replace(/\s+/g, " ").trim()
  if (!value) return null
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value
}

function toRecord(row: Prospect): ContactRecord {
  const { text, meta } = splitNotes(row.notes)
  const enquiries = [...(meta.enquiries ?? [])].sort((a, b) => b.at.localeCompare(a.at))
  const latest = enquiries[0]
  const open = isInboundOpen({ tier: row.tier, status: row.status, meta })
  return {
    id: row.id,
    label: row.company,
    website: row.website,
    email: latest?.email ?? row.emailAddress,
    name: latest?.name ?? null,
    organisation: latest?.organisation ?? null,
    source: latest ? INBOUND_SOURCE_LABELS[latest.source] : sourceFromAddressNote(row.addressSource),
    snippet: shorten(latest?.message ?? latest?.summary ?? row.evidence ?? text),
    legalDeadline: enquiries.some((enquiry) => enquiry.legalDeadline === true),
    enquiryCount: enquiries.length,
    receivedAt: latest?.at ?? row.createdAt.toISOString(),
    state: stateOf(row, open),
    tier: row.tier,
    status: row.status,
    notes: text,
    enquiries,
    evidence: row.evidence,
    findings: Array.isArray(row.findings) ? row.findings : [],
    scannedAt: row.scannedAt ? row.scannedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    answeredOn: meta.inboundAnsweredOn ?? meta.repliedOn ?? null,
    closedOn: meta.closedOn ?? null,
  }
}

function toRow(record: ContactRecord): ContactRow {
  return {
    id: record.id,
    label: record.label,
    website: record.website,
    email: record.email,
    name: record.name,
    organisation: record.organisation,
    source: record.source,
    snippet: record.snippet,
    legalDeadline: record.legalDeadline,
    enquiryCount: record.enquiryCount,
    receivedAt: record.receivedAt,
    state: record.state,
  }
}

/** Every contact, latest enquiry first. A few dozen rows at most, so no paging. */
export async function listContacts(): Promise<ContactRow[]> {
  const rows = await db.select().from(prospects).where(contactWhere()).orderBy(desc(prospects.updatedAt)).limit(1000)
  return rows.map((row) => toRow(toRecord(row))).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
}

/** One contact, or null when the id is not a contact (a researched prospect nobody heard from). */
export async function findContact(id: string): Promise<ContactRecord | null> {
  const [row] = await db.select().from(prospects).where(eq(prospects.id, id)).limit(1)
  if (!row) return null
  const record = toRecord(row)
  if (record.tier !== "inbound" && record.enquiryCount === 0) return null
  return record
}

/**
 * When each enquiry arrived, as ISO times, for the dashboard's weekly chart. Signals the person did
 * not send on purpose (a signed-in scan, an onboarding goal) are left out; an older row with no
 * structured enquiry counts once, on the day it was created.
 */
export async function listEnquiryTimes(): Promise<string[]> {
  const rows = await db.select().from(prospects).where(contactWhere()).limit(1000)
  const times: string[] = []
  for (const row of rows) {
    const { meta } = splitNotes(row.notes)
    const enquiries = meta.enquiries ?? []
    if (enquiries.length === 0) {
      if (row.tier === "inbound") times.push(row.createdAt.toISOString())
      continue
    }
    for (const enquiry of enquiries) {
      if (enquiry.askedForContact !== false) times.push(enquiry.at)
    }
  }
  return times
}
