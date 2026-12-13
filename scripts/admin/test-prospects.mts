/**
 * Pure unit test for the prospects queue: no database, no network, no email.
 *
 *   - send guards: every refusal, their order, the daily cap, the double-send check
 *     (lib/prospects/send-guards.ts)
 *   - pipeline state kept beside the notes: round trip, marking Sent by hand, the
 *     one-press outcomes, the inbound enquiry flag (lib/prospects/pipeline.ts)
 *   - queue filters read from and written to the URL, the presets, previous and next
 *     (lib/prospects/queue.ts)
 *   - the SQL for presets, ordering and the cap, rendered to text (lib/prospects/queue-sql.ts)
 *   - owner notification links (lib/prospects/links.ts)
 *
 * Every assertion compares primitives.
 * Run: npx tsx --tsconfig tsconfig.json scripts/admin/test-prospects.mts
 */
import assert from "node:assert/strict"
import { PgDialect } from "drizzle-orm/pg-core"
import type { SQL } from "drizzle-orm"
import {
  OUTREACH_CAP_WINDOW_HOURS,
  OUTREACH_DAILY_CAP,
  decideProspectSend,
  hasCaution,
  isSendableAddress,
  outreachDailyCap,
  wasAlreadySent,
  type SendFacts,
} from "../../lib/prospects/send-guards"
import {
  FOLLOW_UP_DAYS,
  FOLLOW_UP_NOTES_PATTERN,
  INBOUND_OPEN_NOTES_PATTERN,
  MAX_ENQUIRIES,
  PROSPECT_META_PREFIX,
  SENT_BY_HAND_NOTES_PATTERN,
  STOP_STATUS_REASONS,
  addEnquiry,
  applyPipelineAction,
  applyStatusChange,
  buildEnquiry,
  composeNotes,
  flagInboundEnquiry,
  inferEnquiryFromNote,
  isFollowUpDue,
  isInboundOpen,
  isRepeatEnquiry,
  isStopStatus,
  pipelineView,
  recordSend,
  splitAbout,
  splitNotes,
  type PipelineState,
  type ProspectMeta,
} from "../../lib/prospects/pipeline"
import {
  PROSPECT_PRESETS,
  READY_PRESET_FILTER,
  RECENT_ARRIVALS_FILTERS,
  defaultFilters,
  hasExtraFilters,
  pageCount,
  pageForIndex,
  parseProspectFilters,
  parseQueueHint,
  prospectDetailHref,
  prospectListHref,
  prospectQueryString,
  queuePosition,
  queuePositionLabel,
} from "../../lib/prospects/queue"
import {
  inboundFlaggedElsewhereSql,
  likeContains,
  prospectOrderBy,
  prospectWhere,
  sentInWindowSql,
} from "../../lib/prospects/queue-sql"
import { inboundProspectAdminUrl, isDomainKey, websiteHost } from "../../lib/prospects/links"

let cases = 0
function check(name: string, got: string | number | boolean | null | undefined, want: string | number | boolean | null | undefined) {
  assert.equal(got, want, name)
  cases++
}

const NOW = new Date("2026-12-13T12:00:00.000Z")
const TODAY = "2026-12-13"
const IN_A_WEEK = "2026-12-20"
const DAY = 86_400_000

// ---------------------------------------------------------------------------
// Send guards
// ---------------------------------------------------------------------------
const baseFacts: SendFacts = {
  isTest: false,
  emailAddress: "hello@example.co.uk",
  tier: "send-now",
  status: "new",
  caution: null,
  cautionAcknowledged: false,
  sentAt: null,
  confirmResend: false,
  suppressed: false,
  sentInWindow: 0,
  oldestInWindow: null,
  cap: OUTREACH_DAILY_CAP,
  now: NOW,
}
const decide = (over: Partial<SendFacts>) => decideProspectSend({ ...baseFacts, ...over })
const codeOf = (over: Partial<SendFacts>) => {
  const decision = decide(over)
  return decision.ok ? "OK" : decision.code
}

check("the daily cap is 30", OUTREACH_DAILY_CAP, 30)
check("the cap window is 24 hours", OUTREACH_CAP_WINDOW_HOURS, 24)
check("a clean prospect can be sent", codeOf({}), "OK")
const clean = decide({})
check("a first send is not a resend", clean.ok && clean.isResend, false)

check("a test skips every recipient check", codeOf({ isTest: true, emailAddress: null, status: "dead", suppressed: true, sentInWindow: 99 }), "OK")

check("no address is refused", codeOf({ emailAddress: null }), "NO_ADDRESS")
check("an empty address is refused", codeOf({ emailAddress: "  " }), "NO_ADDRESS")
check("a malformed address is refused", codeOf({ emailAddress: "not an address" }), "NO_ADDRESS")
check("isSendableAddress accepts a plain address", isSendableAddress(" a@b.co "), true)
check("isSendableAddress refuses a missing domain", isSendableAddress("a@b"), false)

check("LinkedIn-only tier is refused", codeOf({ tier: "linkedin-only" }), "BLOCKED_TIER")
check("hold tier is refused", codeOf({ tier: "hold" }), "BLOCKED_TIER")
check("send-careful tier is allowed", codeOf({ tier: "send-careful" }), "OK")
check("inbound tier is allowed", codeOf({ tier: "inbound" }), "OK")

for (const status of ["replied", "won", "dead"] as const) {
  check(`status ${status} is a stop status`, isStopStatus(status), true)
  check(`status ${status} is refused`, codeOf({ status }), "STOP_STATUS")
}
const dead = decide({ status: "dead" })
check("a stop status explains itself", dead.ok ? null : dead.message, STOP_STATUS_REASONS.dead)
check("a stop status answers 409", dead.ok ? null : dead.httpStatus, 409)
check("status new is not a stop status", isStopStatus("new"), false)
check("status sent is not a stop status", isStopStatus("sent"), false)

check("an unsubscribed address is refused", codeOf({ suppressed: true }), "SUPPRESSED")
check("an unreadable unsubscribe list refuses", codeOf({ suppressed: null }), "SUPPRESSION_UNKNOWN")
const unknown = decide({ suppressed: null })
check("an unreadable list answers 503", unknown.ok ? null : unknown.httpStatus, 503)

check("hasCaution ignores whitespace", hasCaution("   "), false)
check("hasCaution sees a note", hasCaution("France is opt-in"), true)
check("an unread caution is refused", codeOf({ caution: "Do not email, France is opt-in" }), "CAUTION_UNACKNOWLEDGED")
check("an acknowledged caution is allowed", codeOf({ caution: "Check the contact first", cautionAcknowledged: true }), "OK")
check("a blank caution needs no acknowledgement", codeOf({ caution: "  " }), "OK")

check("a sent prospect is refused without confirmation", codeOf({ sentAt: new Date(NOW.getTime() - 3 * DAY), status: "sent" }), "ALREADY_SENT")
check("status Sent with no date is still refused", codeOf({ status: "sent", sentAt: null }), "ALREADY_SENT")
const already = decide({ sentAt: new Date("2026-12-01T09:00:00.000Z"), status: "sent" })
check("the refusal carries the earlier send", already.ok ? null : (already.sentAt ?? null), "2026-12-01T09:00:00.000Z")
const resend = decide({ sentAt: new Date("2026-12-01T09:00:00.000Z"), status: "sent", confirmResend: true })
check("a confirmed resend is allowed", resend.ok, true)
check("a confirmed resend is marked as one", resend.ok && resend.isResend, true)
check("wasAlreadySent: a send date", wasAlreadySent({ sentAt: "2026-12-01T09:00:00.000Z", status: "new" }), true)
check("wasAlreadySent: status sent", wasAlreadySent({ sentAt: null, status: "sent" }), true)
check("wasAlreadySent: neither", wasAlreadySent({ sentAt: null, status: "new" }), false)

check("29 sends leave room for one more", codeOf({ sentInWindow: 29 }), "OK")
check("30 sends reach the cap", codeOf({ sentInWindow: 30 }), "DAILY_CAP")
const capped = decide({ sentInWindow: 30, oldestInWindow: new Date("2026-12-12T15:30:00.000Z") })
check("the cap answers 429", capped.ok ? null : capped.httpStatus, 429)
check("the cap says when it frees up", capped.ok ? null : (capped.retryAt ?? null), "2026-12-13T15:30:00.000Z")
check("the cap message gives the count", capped.ok ? false : capped.message.includes("30 of 30"), true)
check("a lower cap is honoured", codeOf({ sentInWindow: 5, cap: 5 }), "DAILY_CAP")

// Order: the first reason that applies is the one reported.
check("stop status before unsubscribe", codeOf({ status: "dead", suppressed: true }), "STOP_STATUS")
check("unsubscribe before caution", codeOf({ suppressed: true, caution: "Careful" }), "SUPPRESSED")
check("caution before double send", codeOf({ caution: "Careful", status: "sent", sentAt: NOW }), "CAUTION_UNACKNOWLEDGED")
check("double send before the cap", codeOf({ status: "sent", sentAt: NOW, sentInWindow: 30 }), "ALREADY_SENT")
check("blocked tier before stop status", codeOf({ tier: "hold", status: "dead" }), "BLOCKED_TIER")

check("cap: default", outreachDailyCap({}), 30)
check("cap: from the environment", outreachDailyCap({ PROSPECT_OUTREACH_DAILY_CAP: "45" }), 45)
check("cap: zero falls back", outreachDailyCap({ PROSPECT_OUTREACH_DAILY_CAP: "0" }), 30)
check("cap: text falls back", outreachDailyCap({ PROSPECT_OUTREACH_DAILY_CAP: "lots" }), 30)
check("cap: above 500 falls back", outreachDailyCap({ PROSPECT_OUTREACH_DAILY_CAP: "501" }), 30)
check("cap: 500 is allowed", outreachDailyCap({ PROSPECT_OUTREACH_DAILY_CAP: "500" }), 500)

// ---------------------------------------------------------------------------
// Marking Sent by hand, and the double-send check that must then fire
// ---------------------------------------------------------------------------
const fresh: PipelineState = { tier: "send-now", status: "new", sentAt: null, meta: {} }
const handMarked = applyStatusChange(fresh, "sent", NOW)
check("marking sent by hand succeeds", handMarked.ok, true)
if (!handMarked.ok) throw new Error("unreachable")
check("marking sent by hand stamps sent_at", handMarked.sentAt?.toISOString() ?? null, NOW.toISOString())
check("marking sent by hand is recorded as such", handMarked.meta.sentByHand, true)
check("marking sent by hand sets the follow-up date", handMarked.meta.followUpOn, IN_A_WEEK)
check(
  "the double-send check fires after a hand mark",
  codeOf({ status: handMarked.status, sentAt: handMarked.sentAt }),
  "ALREADY_SENT",
)
const earlier = new Date("2026-12-01T09:00:00.000Z")
const remarked = applyStatusChange({ tier: "send-now", status: "dead", sentAt: earlier, meta: {} }, "sent", NOW)
check("an existing send date is kept", remarked.ok ? remarked.sentAt?.toISOString() : null, earlier.toISOString())
check("an existing send is not called a hand mark", remarked.ok ? (remarked.meta.sentByHand ?? false) : null, false)
const unchanged = applyStatusChange(fresh, "new", NOW)
check("the same status changes nothing", unchanged.ok ? unchanged.summary : null, "Status unchanged.")

const handNotes = composeNotes("Called them first.", handMarked.meta)
check("the hand mark is visible to SQL", new RegExp(SENT_BY_HAND_NOTES_PATTERN).test(handNotes ?? ""), true)
const afterRealSend = composeNotes("Called them first.", recordSend(handMarked.meta, NOW))
check("a real send clears the hand mark", new RegExp(SENT_BY_HAND_NOTES_PATTERN).test(afterRealSend ?? ""), false)

// ---------------------------------------------------------------------------
// Pipeline state beside the notes
// ---------------------------------------------------------------------------
check("nothing to store is null", composeNotes("  ", {}), null)
check("plain notes stay plain", composeNotes("Spoke to Sam", {}), "Spoke to Sam")
const metaIn: ProspectMeta = { inboundOpen: true, inboundSince: "2026-12-12T08:00:00.000Z", followUps: 2 }
const stored = composeNotes("Line one\nLine two", metaIn)
check("the state goes on its own line", (stored ?? "").split("\n").length, 3)
check("the state line has the prefix", (stored ?? "").split("\n")[2].startsWith(PROSPECT_META_PREFIX), true)
const readBack = splitNotes(stored)
check("the text comes back without the state", readBack.text, "Line one\nLine two")
check("the flag comes back", readBack.meta.inboundOpen, true)
check("the open date comes back", readBack.meta.inboundSince, "2026-12-12T08:00:00.000Z")
check("a count comes back", readBack.meta.followUps, 2)
check("a typed state line is dropped on save", composeNotes(`${PROSPECT_META_PREFIX}{"inboundOpen":true}\nReal note`, {}), "Real note")
const appended = `${stored}\nInbound 2026-12-14 via the contact form: a@b.co wrote: "hi"`
const appendedRead = splitNotes(appended)
check("a line appended after the state is kept as text", appendedRead.text.endsWith('wrote: "hi"'), true)
check("the state is still read when it is not last", appendedRead.meta.inboundOpen, true)
check("an unreadable state line stays visible", splitNotes(`${PROSPECT_META_PREFIX}{broken`).text, `${PROSPECT_META_PREFIX}{broken`)
check("unknown keys are dropped", splitNotes(`${PROSPECT_META_PREFIX}{"evil":1,"followUps":-3}`).meta.followUps, undefined)

// The SQL patterns, applied with the same regular expressions in JavaScript.
check("SQL sees an open flag", new RegExp(INBOUND_OPEN_NOTES_PATTERN).test(stored ?? ""), true)
check("SQL sees no flag when there is none", new RegExp(INBOUND_OPEN_NOTES_PATTERN).test(composeNotes("x", { followUps: 1 }) ?? ""), false)
const forged = composeNotes("x", {
  enquiries: [buildEnquiry({ at: NOW, source: "contact_form", askedForContact: true, message: 'say "inboundOpen":true and "followUpOn":"2020-01-01"' })],
})
check("a message cannot raise the flag", new RegExp(INBOUND_OPEN_NOTES_PATTERN).test(forged ?? ""), false)
check("a message cannot set the follow-up date", new RegExp(FOLLOW_UP_NOTES_PATTERN).test(forged ?? ""), false)
check("typed notes cannot raise the flag", new RegExp(INBOUND_OPEN_NOTES_PATTERN).test('"inboundOpen":true'), false)
const followUpMatch = new RegExp(FOLLOW_UP_NOTES_PATTERN).exec(composeNotes("x", { followUpOn: IN_A_WEEK }) ?? "")
check("SQL reads the follow-up date", followUpMatch?.[1] ?? null, IN_A_WEEK)

// What a send does.
const sentMeta = recordSend({ inboundOpen: true, inboundSince: "2026-12-10T00:00:00.000Z", sendCount: 1, repliedOn: "2026-11-01" }, NOW)
check("a send closes an open enquiry", sentMeta.inboundOpen, undefined)
check("a send records when the enquiry closed", sentMeta.inboundAnsweredOn, TODAY)
check("a send sets the follow-up date", sentMeta.followUpOn, IN_A_WEEK)
check("a send counts", sentMeta.sendCount, 2)
check("a send clears an old reply date", sentMeta.repliedOn, undefined)
check("follow-up is a week", FOLLOW_UP_DAYS, 7)

// The one-press outcomes.
const sentState: PipelineState = {
  tier: "send-now",
  status: "sent",
  sentAt: new Date("2026-12-05T10:00:00.000Z"),
  meta: { followUpOn: "2026-12-12", sendCount: 1 },
}
const replied = applyPipelineAction(sentState, "replied", NOW)
check("Replied sets the status", replied.ok ? replied.status : null, "replied")
check("Replied records the day", replied.ok ? replied.meta.repliedOn : null, TODAY)
check("Replied ends the follow-up", replied.ok ? (replied.meta.followUpOn ?? null) : "x", null)
check("Replied keeps the send date", replied.ok ? replied.sentAt?.toISOString() : null, "2026-12-05T10:00:00.000Z")

const followUp = applyPipelineAction(sentState, "follow-up", NOW)
check("No reply keeps the status", followUp.ok ? followUp.status : null, "sent")
check("No reply moves the follow-up a week on", followUp.ok ? followUp.meta.followUpOn : null, IN_A_WEEK)
check("No reply counts", followUp.ok ? followUp.meta.followUps : null, 1)
const followUpAgain = followUp.ok ? applyPipelineAction({ ...sentState, meta: followUp.meta }, "follow-up", NOW) : null
check("No reply counts again", followUpAgain?.ok ? followUpAgain.meta.followUps : null, 2)
check("No reply needs status Sent", applyPipelineAction(fresh, "follow-up", NOW).ok, false)

const notInterested = applyPipelineAction(sentState, "not-interested", NOW)
check("Not interested sets Dead", notInterested.ok ? notInterested.status : null, "dead")
check("Not interested is recorded", notInterested.ok ? notInterested.meta.outcome : null, "not_interested")
check("Not interested records the day", notInterested.ok ? notInterested.meta.closedOn : null, TODAY)
check("a Dead prospect cannot then be emailed", codeOf({ status: "dead", sentAt: sentState.sentAt }), "STOP_STATUS")

// The inbound enquiry flag.
check("answered needs an open enquiry", applyPipelineAction(sentState, "answered", NOW).ok, false)
const newLead: PipelineState = { tier: "inbound", status: "new", sentAt: null, meta: {} }
check("a new inbound lead is open", isInboundOpen(newLead), true)
const answeredLead = applyPipelineAction(newLead, "answered", NOW)
check("answering a new lead sets Replied", answeredLead.ok ? answeredLead.status : null, "replied")
check("answering records the day", answeredLead.ok ? answeredLead.meta.inboundAnsweredOn : null, TODAY)
const flaggedDead: PipelineState = { tier: "send-now", status: "dead", sentAt: null, meta: { inboundOpen: true, inboundSince: "2026-12-12T00:00:00.000Z" } }
check("a flagged Dead prospect is open", isInboundOpen(flaggedDead), true)
const answeredDead = applyPipelineAction(flaggedDead, "answered", NOW)
check("answering a Dead prospect keeps Dead", answeredDead.ok ? answeredDead.status : null, "dead")
check("answering lowers the flag", answeredDead.ok ? (answeredDead.meta.inboundOpen ?? false) : null, false)
const statusChanged = applyStatusChange(flaggedDead, "new", NOW)
check("any status change lowers the flag", statusChanged.ok ? (statusChanged.meta.inboundOpen ?? false) : null, false)
check("a researched send-now prospect is not open", isInboundOpen({ tier: "send-now", status: "new", meta: {} }), false)

const firstEnquiry = buildEnquiry({ at: "2026-12-12T09:00:00.000Z", source: "contact_form", askedForContact: true, email: "a@acme.com" })
const secondEnquiry = buildEnquiry({ at: "2026-12-13T09:00:00.000Z", source: "assistant", askedForContact: true, email: "a@acme.com" })
const flaggedOnce = flagInboundEnquiry({}, firstEnquiry)
const flaggedTwice = flagInboundEnquiry(flaggedOnce, secondEnquiry)
check("an enquiry raises the flag", flaggedOnce.inboundOpen, true)
check("the flag keeps its first date", flaggedTwice.inboundSince, "2026-12-12T09:00:00.000Z")
check("enquiries are kept newest first", flaggedTwice.enquiries?.[0]?.source, "assistant")
check("a signal is recorded without the flag", addEnquiry({}, firstEnquiry).inboundOpen, undefined)
let many: ProspectMeta = {}
for (let index = 0; index < MAX_ENQUIRIES + 3; index += 1) {
  many = flagInboundEnquiry(many, buildEnquiry({ at: new Date(NOW.getTime() + index * 1000), source: "contact_form", askedForContact: true }))
}
check("only the newest enquiries are kept", many.enquiries?.length, MAX_ENQUIRIES)
const scanEnquiry = buildEnquiry({ at: NOW, source: "scan_unlock", askedForContact: true, email: "A@acme.com", scanId: "3f2b8f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b" })
check("the same scan unlocked twice is one enquiry", isRepeatEnquiry(addEnquiry({}, scanEnquiry), { ...scanEnquiry, email: "a@acme.com" }), true)
check("a different scan is a new enquiry", isRepeatEnquiry(addEnquiry({}, scanEnquiry), { ...scanEnquiry, scanId: "4f2b8f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b" }), false)

// Follow-up timing and the view the screens read.
const sentDaysAgo = (days: number) => ({ status: "sent", sentAt: new Date(NOW.getTime() - days * DAY), updatedAt: null, meta: {} })
check("8 days after a send, a follow-up is due", isFollowUpDue(sentDaysAgo(8), NOW), true)
check("7 days after a send, a follow-up is due", isFollowUpDue(sentDaysAgo(7), NOW), true)
check("6 days after a send, nothing is due", isFollowUpDue(sentDaysAgo(6), NOW), false)
check("a pushed follow-up is not due", isFollowUpDue({ ...sentDaysAgo(20), meta: { followUpOn: IN_A_WEEK } }, NOW), false)
check("a replied prospect is never due", isFollowUpDue({ ...sentDaysAgo(20), status: "replied" }, NOW), false)
check(
  "an old hand mark with no date uses the last edit",
  isFollowUpDue({ status: "sent", sentAt: null, updatedAt: new Date(NOW.getTime() - 10 * DAY), meta: {} }, NOW),
  true,
)
const view = pipelineView({ tier: "send-now", ...sentDaysAgo(5) }, NOW)
check("days since the send", view.daysSinceSent, 5)
check("the send date is shown", view.sentOn, new Date(NOW.getTime() - 5 * DAY).toISOString())
check("the follow-up date is shown", view.followUpOn, "2026-12-15")
check("not due yet", view.followUpDue, false)

// Reading older notes into structured context.
const contactNote =
  'Inbound 2026-12-13 via the contact form (Accessibility audit): Jo <jo@acme.com> wrote: "About: nothing." About: Product Audit (Accessibility audit), Monthly plan. Says they have a legal deadline or have received a demand letter.'
const fromContact = inferEnquiryFromNote(contactNote, { email: "jo@acme.com", at: NOW })
check("contact note: source", fromContact.source, "contact_form")
check("contact note: topic", fromContact.topic, "Accessibility audit")
check("contact note: service", fromContact.service, "Accessibility audit")
check("contact note: package", fromContact.package, "Product Audit, Monthly plan")
check("contact note: legal deadline", fromContact.legalDeadline, true)
check("brief note: topic", inferEnquiryFromNote("Inbound 2026-12-13 via the project brief: Jo.", { email: "j@a.co", at: NOW }).topic, "Project brief")
check("onboarding is a signal", inferEnquiryFromNote("Inbound 2026-12-13 via account onboarding: Jo", { email: "j@a.co", at: NOW }).askedForContact, false)
check("Curb note: source", inferEnquiryFromNote("Inbound 2026-12-13 via the Curb assistant: Jo.", { email: "j@a.co", at: NOW }).source, "assistant")
check("no legal flag when not ticked", inferEnquiryFromNote("Inbound via the contact form (General): x", { email: "j@a.co", at: NOW }).legalDeadline, undefined)
check("splitAbout: a plain service", splitAbout("Accessibility audit").service, "Accessibility audit")
check("splitAbout: package without a plan", splitAbout("Quick Scan (Accessibility audit)").package, "Quick Scan")

// ---------------------------------------------------------------------------
// Queue filters in the URL
// ---------------------------------------------------------------------------
const dashboardInbound = parseProspectFilters(new URLSearchParams("tier=inbound&status=new"))
check("dashboard inbound link: view", dashboardInbound.view, "all")
check("dashboard inbound link: tier", dashboardInbound.tier, "inbound")
check("dashboard inbound link: status", dashboardInbound.status, "new")
check("dashboard inbound link: written back the same", prospectQueryString(dashboardInbound), "tier=inbound&status=new")
const dashboardReady = parseProspectFilters({ tier: "send-now", status: "new" })
check("dashboard ready link: tier", dashboardReady.tier, "send-now")
check("dashboard ready link: status", dashboardReady.status, "new")
check("dashboard ready link: written back the same", prospectQueryString(dashboardReady), "tier=send-now&status=new")
check("dashboard sent link", parseProspectFilters({ status: "sent" }).status, "sent")
check("the dashboard links count as filters", hasExtraFilters(dashboardReady), true)

const junk = parseProspectFilters(new URLSearchParams("tier=bogus&status=maybe&sort=random&added=1y&caution=x&page=-2&view=nope"))
check("unknown view falls back", junk.view, "all")
check("unknown tier falls back", junk.tier, "all")
check("unknown status falls back", junk.status, "all")
check("unknown sort falls back", junk.sort, "score-desc")
check("unknown added falls back", junk.added, "any")
check("unknown caution falls back", junk.caution, "any")
check("a negative page falls back", junk.page, 1)
check("an array value uses the first", parseProspectFilters({ status: ["sent", "new"] }).status, "sent")
check("untiered is a filter", parseProspectFilters({ tier: "none" }).tier, "none")

const scores = parseProspectFilters(new URLSearchParams("min=80&max=20"))
check("a reversed score range is swapped: low", scores.minScore, 20)
check("a reversed score range is swapped: high", scores.maxScore, 80)
check("a floor of 0 is no filter", parseProspectFilters({ min: "0" }).minScore, null)
check("a ceiling of 100 is no filter", parseProspectFilters({ max: "100" }).maxScore, null)
check("a score above 100 is held at 100", parseProspectFilters({ min: "150" }).minScore, 100)
check("a non-number score is ignored", parseProspectFilters({ min: "high" }).minScore, null)
check("search is trimmed", parseProspectFilters({ q: "  acme  " }).q, "acme")
check("search is capped", parseProspectFilters({ q: "x".repeat(300) }).q.length, 100)

const ready = parseProspectFilters(new URLSearchParams("view=ready&tier=inbound&status=sent&caution=only"))
check("a preset fixes tier", ready.tier, "all")
check("a preset fixes status", ready.status, "all")
check("a preset fixes caution", ready.caution, "any")
check("a preset has one canonical URL", prospectListHref(ready), "/admin/prospects?view=ready")
check("a preset is not extra filtering", hasExtraFilters(ready), false)
const inboundView = parseProspectFilters({ view: "inbound-open" })
check("inbound queue sorts by last updated", inboundView.sort, "updated-desc")
check("the default sort is left out of the URL", prospectQueryString(inboundView), "view=inbound-open")
check("another sort is written", prospectQueryString({ ...inboundView, sort: "score-desc" }), "view=inbound-open&sort=score-desc")
check("follow-up queue sorts by send date", parseProspectFilters({ view: "follow-up" }).sort, "sent-asc")
check("sorting by last updated is offered", parseProspectFilters({ sort: "updated-desc" }).sort, "updated-desc")
check("the plain list has a bare URL", prospectListHref(defaultFilters()), "/admin/prospects")
check("page 1 is left out", prospectListHref({ ...dashboardReady, page: 1 }), "/admin/prospects?tier=send-now&status=new")
check("page 3 is written", prospectListHref({ ...dashboardReady, page: 3 }), "/admin/prospects?tier=send-now&status=new&page=3")
check("added filter round trip", prospectListHref(RECENT_ARRIVALS_FILTERS), "/admin/prospects?added=24h")

const full = parseProspectFilters(new URLSearchParams("tier=send-now&status=new&country=UK&sector=retail&q=shoe&min=40&max=90&added=7d&caution=none&sort=updated-desc&page=2"))
check("every filter survives a round trip", prospectQueryString(full), "tier=send-now&status=new&country=UK&sector=retail&q=shoe&min=40&max=90&added=7d&caution=none&sort=updated-desc&page=2")

const id = "3f2b8f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b"
const detail = prospectDetailHref(id, { ...ready, page: 4 }, 11)
check("a detail link carries the queue and position, not the page", detail, `/admin/prospects/${id}?view=ready&i=11`)
check("the position hint is read back", parseQueueHint(new URLSearchParams(detail.split("?")[1])), 11)
check("a bad hint is ignored", parseQueueHint({ i: "-4" }), null)
check("a detail link with no queue is bare", prospectDetailHref(id, defaultFilters()), `/admin/prospects/${id}`)
check("the dashboard filters ride along", prospectDetailHref(id, dashboardInbound, 0), `/admin/prospects/${id}?tier=inbound&status=new&i=0`)

// The presets.
check("three presets", PROSPECT_PRESETS.length, 3)
check("preset 1 label", PROSPECT_PRESETS[0].label, "Ready to send")
check("preset 2 label", PROSPECT_PRESETS[1].label, "Inbound, not answered")
check("preset 3 label", PROSPECT_PRESETS[2].label, "Sent, no reply after 7 days")
check("ready means send-now", READY_PRESET_FILTER.tier, "send-now")
check("ready means new", READY_PRESET_FILTER.status, "new")
check("ready means no caution", READY_PRESET_FILTER.caution, "none")

// ---------------------------------------------------------------------------
// Previous and next
// ---------------------------------------------------------------------------
const ids = ["a", "b", "c", "d", "e"]
const middle = queuePosition(ids, "c")
check("middle: in queue", middle.inQueue, true)
check("middle: previous", middle.prevId, "b")
check("middle: previous position", middle.prevIndex, 1)
check("middle: next", middle.nextId, "d")
check("middle: next position", middle.nextIndex, 3)
check("middle: label", queuePositionLabel(middle), "3 of 5")
check("first: no previous", queuePosition(ids, "a").prevId, null)
check("first: next", queuePosition(ids, "a").nextId, "b")
check("last: no next", queuePosition(ids, "e").nextId, null)
check("last: label", queuePositionLabel(queuePosition(ids, "e")), "5 of 5")

// "c" was sent from "Ready to send" and has left it; it was at position 2.
const afterSend = ["a", "b", "d", "e"]
const gap = queuePosition(afterSend, "c", 2)
check("left the queue: not in it", gap.inQueue, false)
check("left the queue: previous is the one before the gap", gap.prevId, "b")
check("left the queue: next is the one that moved up", gap.nextId, "d")
check("left the queue: next keeps the old position", gap.nextIndex, 2)
check("left the queue: label", queuePositionLabel(gap), "Not in this queue, 4 left")
check("the next prospect is found by id afterwards", queuePositionLabel(queuePosition(afterSend, "d", 3)), "3 of 4")
check("a hint past the end: no next", queuePosition(afterSend, "z", 99).nextId, null)
check("a hint past the end: previous is the last", queuePosition(afterSend, "z", 99).prevId, "e")
check("no hint: next is the first", queuePosition(afterSend, "z").nextId, "a")
check("an empty queue", queuePositionLabel(queuePosition([], "z", 3)), "Not in this queue, which is now empty")

const big = Array.from({ length: 209 }, (_, index) => `p${index}`)
check("12 of 209", queuePositionLabel(queuePosition(big, "p11")), "12 of 209")
check("page of position 0", pageForIndex(0), 1)
check("page of position 49", pageForIndex(49), 1)
check("page of position 50", pageForIndex(50), 2)
check("pages for 209", pageCount(209), 5)
check("pages for none", pageCount(0), 1)

// ---------------------------------------------------------------------------
// SQL, rendered to text
// ---------------------------------------------------------------------------
const dialect = new PgDialect()
const render = (fragment: SQL | undefined) => (fragment ? dialect.sqlToQuery(fragment) : { sql: "", params: [] as unknown[] })

const readySqlText = render(prospectWhere(parseProspectFilters({ view: "ready" }), NOW))
check("ready: tier is a parameter", readySqlText.params.includes("send-now"), true)
check("ready: status is a parameter", readySqlText.params.includes("new"), true)
check("ready: no caution note", readySqlText.sql.includes('"caution" is null'), true)
const inboundSql = render(prospectWhere(inboundView, NOW))
check("inbound: reads the flag", inboundSql.params.includes(INBOUND_OPEN_NOTES_PATTERN), true)
const followSql = render(prospectWhere(parseProspectFilters({ view: "follow-up" }), NOW))
check("follow-up: compares with today", followSql.params.includes(TODAY), true)
check("follow-up: reads the stored date", followSql.params.includes(FOLLOW_UP_NOTES_PATTERN), true)
check("no filters, no where", prospectWhere(defaultFilters(), NOW) === undefined, true)
const dashboardSql = render(prospectWhere(dashboardInbound, NOW))
check("dashboard filter: tier parameter", dashboardSql.params.includes("inbound"), true)

const inboundOrder = prospectOrderBy(inboundView)
check("inbound order: an existing prospect with a new enquiry comes first", render(inboundOrder[0]).sql.includes("not ("), true)
check("inbound order: then any open flag", render(inboundOrder[1]).sql.includes("~"), true)
check("inbound order: then last updated", render(inboundOrder[2]).sql.includes('"updated_at" desc'), true)
check("every order ends on the id", render(inboundOrder[inboundOrder.length - 1]).sql, '"prospects"."id" asc')
const readyOrder = prospectOrderBy(parseProspectFilters({ view: "ready" }))
check("ready order ends on the id", render(readyOrder[readyOrder.length - 1]).sql, '"prospects"."id" asc')

const capSql = render(sentInWindowSql(NOW))
check("the cap leaves out hand marks", capSql.params.includes(SENT_BY_HAND_NOTES_PATTERN), true)
check("the cap window starts 24 hours back", capSql.params.some((value) => value === new Date(NOW.getTime() - DAY).toISOString()), true)
check("flagged elsewhere excludes the inbound filter", render(inboundFlaggedElsewhereSql()).sql.includes("not ("), true)
check("LIKE wildcards are escaped", likeContains("50%_off\\"), "%50\\%\\_off\\\\%")

// ---------------------------------------------------------------------------
// Links in owner notifications
// ---------------------------------------------------------------------------
check(
  "a notification links to the prospect inside the inbound queue",
  inboundProspectAdminUrl("https://accessibility.build/", id),
  `https://accessibility.build/admin/prospects/${id}?view=inbound-open`,
)
check("without an id it links to the queue", inboundProspectAdminUrl("https://accessibility.build", null), "https://accessibility.build/admin/prospects?view=inbound-open")
check("a bad id links to the queue", inboundProspectAdminUrl("https://accessibility.build", "../../etc"), "https://accessibility.build/admin/prospects?view=inbound-open")
check("websiteHost drops www and case", websiteHost("https://www.Example.com/about"), "example.com")
check("websiteHost reads a bare domain", websiteHost("example.co.uk"), "example.co.uk")
check("websiteHost of nothing", websiteHost(""), null)
check("a domain key", isDomainKey("acme.com"), true)
check("a mailbox key", isDomainKey("jo@gmail.com"), false)
check("a company-name key", isDomainKey("White Stuff"), false)

console.log(`prospects: ${cases} checks passed`)
