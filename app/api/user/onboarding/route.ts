import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { getUser } from "@/lib/credits"
import { getPostHogClient } from "@/lib/posthog-server"
import { isoDay, leadKey, notifyOwnerOfLead, saveInboundLead } from "@/app/api/contact/inbound-lead"

// A goal that says the person may buy. Selecting it used to be saved to user
// metadata and read by nothing; it now reaches the same inbound lead list the
// contact form and the free scan feed.
const BUYING_GOAL = "service-support"

const roleLabels = {
  developer: "Developer or engineer",
  designer: "Designer",
  product: "Product, QA, or project lead",
  content: "Content or document specialist",
  consultant: "Accessibility consultant",
  other: "Another role",
} as const

// Kept in step with the labels in components/auth/onboarding-client.tsx.
const goalLabels = {
  "wcag-aa": "Understand or work toward WCAG 2.2 AA",
  "audit-existing-site": "Audit an existing website or application",
  "design-system": "Improve components or a design system",
  documents: "Review images, PDFs, or compliance documents",
  training: "Build accessibility knowledge",
  "service-support": "Evaluate professional accessibility support",
} as const

/**
 * Records the buying signal as an inbound prospect and tells the owner. The
 * person ticked a box; they did not write to anyone, so the row says so and the
 * notification carries no reply-to. Never throws: onboarding must finish even
 * when the lead cannot be saved.
 */
async function recordBuyingSignal(person: {
  userId: string
  email: string
  firstName: string | null
  lastName: string | null
  role: keyof typeof roleLabels
  goals: (keyof typeof goalLabels)[]
}) {
  // Accounts created without an address get a placeholder one; there is nobody to follow up with.
  if (!person.email || person.email.endsWith("@users.accessibility.build")) return

  const email = person.email.toLowerCase()
  const name = [person.firstName, person.lastName].filter(Boolean).join(" ") || "A signed-in user"
  const who = `${name} <${email}>`
  const role = roleLabels[person.role]
  const goals = person.goals.map((goal) => goalLabels[goal]).join("; ")
  const chosen = goalLabels[BUYING_GOAL]

  let saved = false
  let prospectId: string | null = null
  let existingProspect = false
  try {
    const result = await saveInboundLead({
      key: leadKey(email, null),
      website: null,
      email,
      sendability: `Account holder who chose "${chosen}" during onboarding. They did not ask to be contacted, so check consent before emailing`,
      addressSource: "Account email of a signed-in user, from onboarding on accessibility.build",
      evidence: `Signal from account onboarding, not a scan, so no audit findings are attached. Role: ${role}. Goals: ${goals}.`,
      note: `Inbound ${isoDay()} via account onboarding: ${who} chose "${chosen}". Role: ${role}. Goals: ${goals}. They did not send a message.`,
      // Below the 60 that a written enquiry starts from: a ticked box is a weaker signal.
      score: 50,
      context: {
        source: "onboarding",
        askedForContact: false,
        name: name === "A signed-in user" ? undefined : name,
        email,
        summary: `Role: ${role}. Goals: ${goals}.`,
      },
    })
    saved = true
    prospectId = result.id
    existingProspect = result.existing
  } catch (error) {
    console.error("onboarding lead upsert failed:", error)
  }

  await notifyOwnerOfLead({
    subject: `Onboarding lead: ${name} is evaluating professional support`,
    intro: `${who} chose "${chosen}" while setting up their account. This is a signal from onboarding, not a message: they have not asked to be contacted.`,
    details: [
      ["Name", name],
      ["Email", email],
      ["Role", role],
      ["Goals", goals],
    ],
    saved,
    prospectId,
    existingProspect,
    ref: `onboarding_${person.userId}`,
  })
}

const onboardingSchema = z.object({
  role: z.enum(["developer", "designer", "product", "content", "consultant", "other"]),
  goals: z.array(z.enum([
    "wcag-aa",
    "audit-existing-site",
    "design-system",
    "documents",
    "training",
    "service-support",
  ])).min(1).max(6),
})

export async function POST(request: Request) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  const parsed = onboardingSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a role and at least one goal" }, { status: 400 })
  }

  const user = await getUser()
  const existingMetadata = user.metadata && typeof user.metadata === "object" && !Array.isArray(user.metadata)
    ? user.metadata as Record<string, unknown>
    : {}

  await db
    .update(users)
    .set({
      metadata: {
        ...existingMetadata,
        onboardingCompleted: true,
        onboardingCompletedAt: new Date().toISOString(),
        accessibilityRole: parsed.data.role,
        accessibilityGoals: parsed.data.goals,
      },
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id))

  // Only the first time the goal is chosen, so editing preferences later does
  // not add a second note or send a second email.
  const previousGoals: unknown[] = Array.isArray(existingMetadata.accessibilityGoals) ? existingMetadata.accessibilityGoals : []
  const buyingSignal = parsed.data.goals.includes(BUYING_GOAL) && !previousGoals.includes(BUYING_GOAL)
  if (buyingSignal) {
    try {
      await recordBuyingSignal({
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: parsed.data.role,
        goals: parsed.data.goals,
      })
    } catch (error) {
      console.error("onboarding lead failed:", error)
    }
  }

  const posthog = getPostHogClient()
  if (posthog) {
    posthog.capture({
      distinctId: userId,
      event: 'onboarding_completed',
      properties: {
        role: parsed.data.role,
        goals: parsed.data.goals,
        goals_count: parsed.data.goals.length,
        buying_signal: buyingSignal,
      },
    })
    await posthog.flush()
  }

  return NextResponse.json({ ok: true })
}
