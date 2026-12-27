import { randomUUID } from "node:crypto"
import { NextRequest, NextResponse, after } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { streamText } from "ai"
import { z } from "zod"
import { cleanSitePath } from "@/lib/site-path"
import { isOpenRouterConfigured } from "@/lib/openrouter"
import { createRateLimit } from "@/lib/rate-limit"
import {
  ASSISTANT_LIMITS,
  META_SEPARATOR,
  PRIVATE_ROUTE_PREFIXES,
  matchesPrefix,
  splitLanguageMarker,
  type AssistantSource,
  type LeadOffer,
} from "@/lib/assistant/config"
import { findPage, searchPage, searchSite, type SearchHit } from "@/lib/assistant/search"
import { buildSystemPrompt, type PageContext } from "@/lib/assistant/prompt"
import { isSameOriginRequest, recordAssistantMessage, requestFacts } from "@/lib/assistant/analytics"
import { classifyIntent, leadScore, shouldOfferContact, type IntentResult } from "@/lib/assistant/intent"
import { ASSISTANT_MODEL, NO_REASONING, openrouter } from "@/lib/assistant/model"
import { capHistory } from "@/lib/tools/assistant-history"
import type { NewAssistantMessage } from "@/lib/db/schema"

// Curb, the site's accessibility assistant. Free and anonymous, so it is rate limited per
// visitor and answers with a small, fast model. Each question is grounded in search results
// from the site index plus the text of the page the visitor is on. Every outcome, including
// refusals, is recorded once for /admin/assistant.

export const runtime = "nodejs"
export const maxDuration = 60

const MODEL = ASSISTANT_MODEL

/** Resolves to null if the promise takes longer than `ms`. */
function within<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), ms)
    }),
  ])
}

const HUB_PAGES = new Set([
  "/",
  "/blog",
  "/checklists",
  "/compliance",
  "/guides",
  "/industries",
  "/learn",
  "/research",
  "/resources",
  "/services",
  "/sitemap-page",
  "/tools",
  "/wcag",
])

const hourlyLimit = createRateLimit({
  max: 30,
  windowMs: 60 * 60 * 1000,
  message: "You have asked a lot of questions in the last hour. Please try again a little later.",
})
const dailyLimit = createRateLimit({
  max: 120,
  windowMs: 24 * 60 * 60 * 1000,
  message: "You have reached today's question limit. Please come back tomorrow.",
})

const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(12000),
})

/** Longest assistant turn sent back to the model as history. */
const MAX_ASSISTANT_TURN_CHARS = 4000
/**
 * Most history sent to the model, in characters: what a real ten-message conversation can reach
 * (five questions at the question cap and five answers at the cap above).
 */
const MAX_HISTORY_CHARS =
  Math.ceil(ASSISTANT_LIMITS.maxHistoryMessages / 2) * (ASSISTANT_LIMITS.maxQuestionChars + MAX_ASSISTANT_TURN_CHARS)

const BodySchema = z.object({
  messages: z.array(MessageSchema).min(1).max(40),
  conversationId: z.string().trim().min(1).max(64).optional(),
  leadState: z.enum(["none", "offered", "submitted", "dismissed"]).optional().default("none"),
  // Set by widgets that understand the metadata appended after the answer. A tab still running
  // an older build of the widget would otherwise show it as text, so it only gets plain text.
  meta: z.literal(1).optional(),
  page: z
    .object({
      path: z.string().max(500),
      title: z.string().max(500).optional().default(""),
      content: z.string().max(20000).optional().default(""),
    })
    .optional(),
})

function json(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } })
}

async function signedInUserId(): Promise<string | null> {
  try {
    return (await auth()).userId ?? null
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now()
  if (!isSameOriginRequest(request)) return json(403, "Requests must come from Accessibility.build.")

  let body: z.infer<typeof BodySchema>
  try {
    body = BodySchema.parse(await request.json())
  } catch {
    return json(400, "That message could not be read. Please try again.")
  }

  const recent = body.messages.slice(-ASSISTANT_LIMITS.maxHistoryMessages)
  const question = recent[recent.length - 1]
  if (question.role !== "user") return json(400, "The last message must be a question.")
  if (question.content.length > ASSISTANT_LIMITS.maxQuestionChars) {
    return json(400, `Please keep questions under ${ASSISTANT_LIMITS.maxQuestionChars} characters.`)
  }
  // The widget never lets a visitor type more than maxQuestionChars, so a longer earlier turn can
  // only come from a forged request. Every turn is cut to its cap and the whole history to a total,
  // so nobody can make the model read ten 12,000-character messages for free.
  const history = capHistory(recent, {
    maxUserChars: ASSISTANT_LIMITS.maxQuestionChars,
    maxAssistantChars: MAX_ASSISTANT_TURN_CHARS,
    maxTotalChars: MAX_HISTORY_CHARS,
  })

  let page: PageContext | null = null
  const sitePath = cleanSitePath(body.page?.path)
  if (body.page && sitePath) {
    const pathname = sitePath.replace(/\/$/, "") || "/"
    const indexed = findPage(pathname)
    const isPrivate = matchesPrefix(pathname, PRIVATE_ROUTE_PREFIXES)
    page = {
      path: pathname,
      title: indexed?.title || body.page.title.slice(0, 200) || pathname,
      description: indexed?.description,
      content: isPrivate ? "" : body.page.content.slice(0, ASSISTANT_LIMITS.maxPageChars),
    }
  }

  const messageId = randomUUID()
  const refersToPage = /\b(this|these|here)\b|\bsummari[sz]e\b/i.test(question.content)
  const baseRow: NewAssistantMessage = {
    id: messageId,
    conversationId: body.conversationId || messageId,
    turn: history.filter((m) => m.role === "user").length,
    userId: await signedInUserId(),
    pagePath: page?.path ?? null,
    pageTitle: page?.title ?? null,
    pageContextSent: Boolean(page?.content),
    refersToPage,
    question: question.content,
    status: "answered",
    model: MODEL,
    ...requestFacts(request),
  }

  if (!isOpenRouterConfigured()) {
    after(() => recordAssistantMessage({ ...baseRow, status: "unavailable", model: null }))
    return json(503, "The assistant is not available right now.")
  }

  const limited = (await hourlyLimit(request)) ?? (await dailyLimit(request))
  if (limited) {
    after(() => recordAssistantMessage({ ...baseRow, status: "rate_limited", model: null }))
    return limited
  }

  // Follow-ups such as "what about on mobile?" need the previous question to search well,
  // and "how do I test for this?" says nothing about its topic until the page title is added.
  const earlierQuestions = history.filter((m) => m.role === "user").slice(-2, -1).map((m) => m.content)
  const query = [question.content, question.content, ...earlierQuestions, refersToPage ? page?.title ?? "" : ""]
  // The sections of the page the visitor is on that answer the question, wherever they sit on the
  // page: the widget only sends the start of the visible text. Not for private pages, whose text
  // is never read, or for author profiles.
  const pageSections =
    page && page.content !== "" && !page.path.startsWith("/authors") ? searchPage(page.path, query.join(" "), { limit: 4 }) : []
  const inPageSections = (hit: SearchHit) => pageSections.some((section) => section.path === hit.path && section.heading === hit.heading && section.text === hit.text)
  // Author profiles are about named people, and Curb never names individuals.
  const hits = searchSite(query.join(" "), { limit: 8 })
    .filter((hit) => !hit.path.startsWith("/authors") && !inPageSections(hit))
    .slice(0, 6)

  // What the visitor wants, judged by a second model call on the conversation. It runs while the
  // answer streams; its verdict is appended after the answer text and logged with the question.
  const intentPromise: Promise<IntentResult | null> = classifyIntent({
    history,
    page: page ? { path: page.path, title: page.title } : null,
    leadState: body.leadState,
    signal: request.signal,
  })

  // Section index pages still inform the answer, but a link to one is rarely the useful next step.
  const sources: AssistantSource[] = []
  for (const hit of hits) {
    if (hit.path === page?.path || HUB_PAGES.has(hit.path) || sources.some((s) => s.path === hit.path)) continue
    sources.push({ path: hit.path, title: hit.title })
    if (sources.length === 3) break
  }

  // Exactly one row per question, whichever way the stream ends. Every ending resolves `outcome`
  // (the first one wins), and the write happens in after(), registered here inside the request
  // so the platform keeps the function alive for it. A visitor pressing Stop cancels the
  // response stream, and the SDK's own onAbort never fires then, so the request's abort signal
  // is watched directly.
  let streamed = ""
  let firstTokenAt: number | null = null
  let settle: (patch: Partial<NewAssistantMessage>) => void = () => undefined
  const outcome = new Promise<Partial<NewAssistantMessage>>((resolve) => {
    settle = (patch) => resolve({ ...patch, latencyMs: Date.now() - startedAt })
  })
  const stopped = () => settle({ status: "aborted", answer: splitLanguageMarker(streamed).text || null })
  request.signal.addEventListener("abort", stopped, { once: true })

  after(async () => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const patch = await Promise.race([
      outcome,
      new Promise<Partial<NewAssistantMessage>>((resolve) => {
        timer = setTimeout(() => resolve({ status: "error", answer: splitLanguageMarker(streamed).text || null, errorMessage: "No outcome within 55 seconds" }), 55_000)
      }),
    ])
    clearTimeout(timer)
    request.signal.removeEventListener("abort", stopped)
    const intent = await within(intentPromise, 15_000)
    await recordAssistantMessage({
      ...baseRow,
      searchHits: hits.length + pageSections.length,
      topScore: hits[0]?.score ?? null,
      sources,
      firstTokenMs: firstTokenAt ? firstTokenAt - startedAt : null,
      intent: intent?.intent ?? null,
      intentConfidence: intent?.confidence ?? null,
      intentServices: intent?.services ?? null,
      intentUrgency: intent?.urgency ?? null,
      intentTrigger: intent?.trigger ?? null,
      intentSummary: intent?.summary ?? null,
      leadScore: intent ? leadScore(intent) : null,
      leadOffered: patch.status === "answered" && shouldOfferContact(intent, body.leadState),
      ...patch,
    })
  })

  const result = streamText({
    model: openrouter.chatModel(MODEL),
    system: buildSystemPrompt({ hits, page, pageSections, leadState: body.leadState, today: new Date().toISOString().slice(0, 10) }),
    messages: history.map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? m.content.slice(0, 4000) : m.content,
    })),
    maxOutputTokens: 1500,
    temperature: 0.3,
    providerOptions: NO_REASONING,
    abortSignal: request.signal,
    onChunk: ({ chunk }) => {
      if (chunk.type !== "text-delta") return
      firstTokenAt ??= Date.now()
      streamed += chunk.text
    },
    onFinish: ({ text, totalUsage }) =>
      settle({
        status: splitLanguageMarker(text).text.trim() ? "answered" : "empty",
        answer: splitLanguageMarker(text).text,
        inputTokens: totalUsage.inputTokens ?? null,
        outputTokens: totalUsage.outputTokens ?? null,
      }),
    onError: ({ error }) => {
      console.error("Assistant stream failed:", error)
      settle({
        status: "error",
        answer: splitLanguageMarker(streamed).text || null,
        errorMessage: error instanceof Error ? error.message : String(error),
      })
    },
    onAbort: stopped,
  })

  // The answer text, then META_SEPARATOR and a JSON object saying whether to show the contact
  // form. The classifier has usually finished long before the answer; if not, the form is
  // skipped rather than holding the stream open.
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const delta of result.textStream) controller.enqueue(encoder.encode(delta))
        if (body.meta !== 1) return
        const intent = await within(intentPromise, 3_000)
        const lead: LeadOffer | null =
          intent && shouldOfferContact(intent, body.leadState)
            ? {
                services: intent.services,
                prefill: {
                  name: intent.name ?? "",
                  email: intent.email ?? "",
                  organisation: intent.organisation ?? "",
                  website: intent.website ?? "",
                  message: intent.requestDraft,
                },
              }
            : null
        controller.enqueue(encoder.encode(`${META_SEPARATOR}${JSON.stringify({ lead })}`))
      } catch {
        // The visitor stopped the answer or left; the outcome is recorded by the abort handler.
      } finally {
        try {
          controller.close()
        } catch {
          // Already closed by a cancelled request.
        }
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Assistant-Message-Id": messageId,
      "X-Assistant-Sources": encodeURIComponent(JSON.stringify(sources)),
    },
  })
}
