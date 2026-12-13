import { NextRequest, NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import { z } from "zod"
import { createRateLimit } from "@/lib/rate-limit"
import { company } from "@/lib/company"
import { isSameOriginRequest } from "@/lib/assistant/analytics"
import { getPostHogClient } from "@/lib/posthog-server"
import { sendEnquiryAcknowledgement } from "@/lib/email/service"
import {
  contactReasons,
  describeEnquiry,
  hasEnquirySelection,
  isProjectEnquiry,
  needsFiles,
  reasonLabel,
  resolveEnquiryContext,
  serviceLabel,
  serviceOptions,
  type ContactReason,
  type ServiceKey,
} from "@/components/contact/enquiry-context"
import { enquiryNames } from "@/components/contact/enquiry-names"
import { isoDay, leadKey, normaliseLeadWebsite, notifyOwnerOfLead, saveInboundLead } from "./inbound-lead"

// Both forms on /contact post here first.
//
// A sales enquiry is upserted into `prospects` under the "inbound" tier (the
// same list the free scan and the Curb assistant feed) and the owner is emailed
// with the sender as reply-to. The forms fall back to Formspree whenever this
// route does not answer 2xx, so a database or email outage never loses a message.
//
// Tool support, accessibility barrier reports and privacy or billing requests
// are emailed to the owner but NOT written to the prospects list: someone
// asking for their data to be deleted should not end up in a sales pipeline.

export const runtime = "nodejs"

const contactRateLimit = createRateLimit({
  max: 5,
  windowMs: 60 * 60 * 1000,
  message: `Too many messages from this connection. Please email ${company.email} instead.`,
})

const reasonKeys = contactReasons.map(([value]) => value) as [ContactReason, ...ContactReason[]]
const serviceKeys = serviceOptions.map(([value]) => value) as [ServiceKey, ...ServiceKey[]]

const text = (max: number) => z.string().trim().max(max)

const shared = {
  name: z.string().trim().min(1, "Enter your name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address, like name@example.com.").max(254),
  organization: text(160).optional().default(""),
  website: text(300).optional().default(""),
  legalDeadline: z.boolean().optional().default(false),
  // What the sender had selected on the page they came from. Checked against
  // the real packages below; unknown values are dropped, never stored.
  context: z
    .object({ service: text(80), package: text(80), band: text(80), plan: text(80) })
    .partial()
    .optional(),
  // Honeypot: hidden from people, so only bots fill it in.
  _gotcha: z.string().max(500).optional(),
}

const quickSchema = z.object({
  form: z.literal("quick"),
  topic: z.enum(reasonKeys),
  message: z.string().trim().min(10, "Add a sentence or two about what you need.").max(5000),
  ...shared,
})

const briefSchema = z.object({
  form: z.literal("brief"),
  serviceType: z.enum(serviceKeys),
  urls: text(4000).optional().default(""),
  technology: text(120),
  pageCount: z.coerce.number().int().min(1).max(100000),
  deliverable: text(60),
  timeline: text(60),
  targetDate: text(40).optional().default(""),
  budget: text(80),
  procurement: z.array(text(80)).max(8).optional().default([]),
  procurementNotes: text(2000).optional().default(""),
  details: text(5000).optional().default(""),
  ...shared,
})

const bodySchema = z.discriminatedUnion("form", [quickSchema, briefSchema])

const LEGAL_FLAG = "Says they have a legal deadline or have received a demand letter."

// Letters, spaces, apostrophes and hyphens only. Built from a string because
// the project compiles to ES6, which has no \p{...} in regex literals.
const PLAIN_NAME = new RegExp("^[\\p{L}\\p{M}' -]{1,60}$", "u")

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const limited = await contactRateLimit(request)
  if (limited) return limited

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json(
      { error: issue?.message ?? "Please check the form.", field: issue?.path[0] ?? null },
      { status: 400 },
    )
  }
  const body = parsed.data
  // Look like success to a bot, store nothing.
  if (body._gotcha) return NextResponse.json({ ok: true })

  const website = body.website ? normaliseLeadWebsite(body.website) : null
  if (body.website && !website) {
    return NextResponse.json(
      { error: "Enter a website address like example.com, or leave it blank.", field: "website" },
      { status: 400 },
    )
  }
  // A brief has no single website field; its first listed URL stands in.
  const leadWebsite =
    website ?? (body.form === "brief" ? normaliseLeadWebsite(body.urls.split(/\s+/).find(Boolean) ?? "") : null)

  const context = resolveEnquiryContext(body.context ?? {}, enquiryNames)
  if (body.form === "brief") {
    // The service chosen in the brief wins over the link the sender arrived on.
    if (context.service && context.service !== body.serviceType) {
      delete context.package
      delete context.band
    }
    context.service = body.serviceType
  }
  const about = describeEnquiry(context, enquiryNames)

  const who = `${body.name} <${body.email}>${body.organization ? ` (${body.organization})` : ""}`
  const today = isoDay()
  const ref = randomUUID()
  const legal = body.legalDeadline

  let commercial: boolean
  let score = 60
  let subject: string
  let intro: string
  let message: string
  let note: string
  let evidence: string
  const details: [string, string][] = [
    ["Name", body.name],
    ["Email", body.email],
    ["Organization", body.organization || "Not given"],
    ["Website", leadWebsite || "Not given"],
  ]

  let enquiryTopic = "Project brief"
  if (body.form === "quick") {
    const topic = reasonLabel(body.topic)
    enquiryTopic = topic
    commercial = body.topic === "project" || body.topic === "general" || hasEnquirySelection(context)
    if (body.topic === "project" || isProjectEnquiry(context)) score += 10

    subject = `${legal ? "Legal deadline. " : ""}${about ?? topic} from ${body.name}`
    intro = `${who} sent a message through the contact form.`
    message = body.message
    details.push(["Topic", topic], ["About", about ?? "Nothing selected"])
    note = `Inbound ${today} via the contact form (${topic}): ${who} wrote: "${body.message.slice(0, 2000)}"${about ? ` About: ${about}.` : ""}`
    evidence = `Enquiry through the contact form, not a scan, so no audit findings are attached. Topic: ${topic}.${about ? ` About: ${about}.` : ""}`
  } else {
    commercial = true
    score += 20

    const scope = [
      `Service: ${serviceLabel(body.serviceType) ?? body.serviceType}`,
      `Technology: ${body.technology || "Not given"}`,
      `Scope: about ${body.pageCount} pages, screens or templates`,
      `Deliverable: ${body.deliverable || "Not given"}`,
      `Timeline: ${body.timeline || "Not given"}${body.targetDate ? `, target ${body.targetDate}` : ""}`,
      `Budget: ${body.budget || "Not given"}`,
      `Procurement: ${body.procurement.length ? body.procurement.join(", ") : "Not given"}`,
    ]

    subject = `${legal ? "Legal deadline. " : ""}Project brief: ${about ?? "accessibility project"} from ${body.name}`
    intro = `${who} sent a project brief through the contact page.`
    message = body.details
    details.push(
      ["About", about ?? "Nothing selected"],
      ...scope.map((line): [string, string] => {
        const [label, ...rest] = line.split(": ")
        return [label, rest.join(": ")]
      }),
      ["URLs", body.urls || "To be shared during discovery"],
      ["Procurement notes", body.procurementNotes || "None"],
    )
    note = `Inbound ${today} via the project brief: ${who}. ${scope.join(". ")}.${about ? ` About: ${about}.` : ""}${body.details ? ` Context: "${body.details.slice(0, 1500)}"` : ""}`
    evidence = `Project brief through the contact page, not a scan, so no audit findings are attached. ${scope.join(". ")}.${about ? ` About: ${about}.` : ""}`
  }

  if (legal) {
    score += 15
    note += ` ${LEGAL_FLAG}`
    evidence += ` ${LEGAL_FLAG}`
  }
  details.push(["Legal deadline or demand letter", legal ? "Yes" : "Not ticked"])
  if (needsFiles(context)) {
    details.push(["Files", "The form has no upload. They were told to reply to your email with the files or a share link."])
  }

  let saved = false
  let existingProspect = false
  let prospectId: string | null = null
  if (commercial) {
    try {
      const result = await saveInboundLead({
        key: leadKey(body.email, leadWebsite),
        website: leadWebsite,
        email: body.email,
        sendability: "Visitor wrote through the contact form and supplied this address themselves",
        addressSource: "Given by the visitor through the contact form on accessibility.build",
        evidence,
        note,
        score,
        // Structured, so the admin shows it as a labelled list instead of parsing the note.
        context: {
          source: "contact_form",
          askedForContact: true,
          name: body.name,
          email: body.email,
          organisation: body.organization || undefined,
          topic: enquiryTopic,
          service: context.service ? (serviceLabel(context.service) ?? context.service) : undefined,
          package: about ?? undefined,
          legalDeadline: legal,
          message: message ? message.slice(0, 600) : undefined,
        },
      })
      saved = true
      existingProspect = result.existing
      prospectId = result.id
    } catch (error) {
      // The owner's email below still carries the whole message.
      console.error("contact lead upsert failed:", error)
    }
  }

  if (commercial) details.push(["Lead score", `${Math.min(100, score)}/100`])
  const notified = await notifyOwnerOfLead({
    subject,
    intro,
    message: message || undefined,
    details,
    saved,
    prospectId,
    existingProspect,
    replyTo: body.email,
    ref: `contact_${ref}`,
  })

  try {
    const posthog = getPostHogClient()
    if (posthog) {
      // No name, address or message text goes to analytics.
      posthog.capture({
        distinctId: `contact_${ref}`,
        event: "contact_lead_captured",
        properties: {
          form: body.form,
          topic: body.form === "quick" ? body.topic : "project-brief",
          service: context.service ?? null,
          has_package: Boolean(context.package || context.band),
          plan: context.plan ?? null,
          legal_deadline: legal,
          saved,
          notified,
          existing_prospect: existingProspect,
        },
      })
      await posthog.flush()
    }
  } catch {
    // Analytics never decides whether an enquiry counts as delivered.
  }

  if (!notified) {
    // Nobody has been told yet, so the form must use its second route.
    return NextResponse.json(
      { error: `Your message could not be sent from here. Please email ${company.email} instead.`, saved },
      { status: 502 },
    )
  }

  // Tell the sender it arrived, only now that it really has. The greeting uses
  // their name only when it looks like a name: the address is typed by a
  // stranger, so free text must not ride along to someone else's inbox.
  try {
    await sendEnquiryAcknowledgement({
      to: body.email,
      name: PLAIN_NAME.test(body.name) ? body.name : "",
      topic: about ?? "",
    })
  } catch (error) {
    console.error("contact acknowledgement failed:", error)
  }

  return NextResponse.json({ ok: true })
}
