import { NextRequest } from 'next/server'
import OpenAI from 'openai'
import { currentUser } from '@clerk/nextjs/server'
import { openrouter, isOpenRouterModel, isOpenRouterConfigured } from '@/lib/openrouter'
import { hasServerUnlimitedAccess } from '@/lib/unlimited-access-server'
import { aiToolRateLimit } from '@/lib/rate-limit'
import { IDEMPOTENCY_HEADER, MODEL_MAX_RETRIES, MODEL_TIMEOUT_MS } from '@/lib/tools/ai-tool-limits'
import { AnalyzeIssueSchema, parseToolBody, type AnalyzeIssueInput } from '@/lib/tools/ai-tool-schemas'
import { readIssueAnalysis } from '@/lib/tools/ai-json'
import {
  ToolRefusalError,
  jsonError,
  modelSignal,
  readIdempotencyKey,
  readJsonBody,
  refusalResponse,
  startToolRun,
} from '@/lib/tools/tool-run'

if (!process.env.OPENAI_API_KEY) {
  throw new Error('Missing OPENAI_API_KEY environment variable')
}

// The SDK's own defaults are a 10 minute timeout and 2 retries, far past this route's time limit.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: MODEL_TIMEOUT_MS,
  maxRetries: MODEL_MAX_RETRIES,
})

const rateLimit = aiToolRateLimit()

// Validated by AnalyzeIssueSchema: every text field has a hard cap before it reaches a prompt.
type RequestBody = AnalyzeIssueInput

function createAnalysisPrompt(data: RequestBody): string {
  const hasCodeSnippet = data.codeSnippet && data.codeSnippet.trim().length > 0
  
  return `Hey there! I'm working on making my application more accessible and I've run into an issue that I could really use your expertise on. I'd love a comprehensive analysis that helps me not just fix this, but understand it deeply.

🔍 THE ACCESSIBILITY ISSUE I'VE DISCOVERED:
${data.issueDescription}

${hasCodeSnippet ? `📝 HERE'S THE RELEVANT CODE:
\`\`\`
${data.codeSnippet}
\`\`\`` : ''}

${data.techStack ? `⚙️ TECH STACK: ${data.techStack}` : ''}
${data.componentType ? `🧩 COMPONENT TYPE: ${data.componentType}` : ''}

What would be incredibly helpful:
• Help me understand exactly which WCAG guidelines this impacts and why
• Paint a picture of how this affects real users - I want to understand the human impact
• Walk me through a comprehensive solution I can implement with confidence
• Show me how to properly test this fix to ensure it actually works
• Share any insights about common pitfalls or edge cases I should watch out for
${!hasCodeSnippet ? `• Since I haven't included specific code, please provide practical HTML/ARIA examples I can adapt
• Show me the progression from basic semantic HTML to enhanced ARIA implementation
• Give me multiple approaches so I can choose what fits best with my architecture` : ''}
• Help me understand the broader accessibility principles at play here

I'm looking for the kind of thorough, thoughtful analysis that will help me become a better accessibility-minded developer. Please be as comprehensive and educational as possible!

Please structure your response to cover:
- A clear, descriptive title and severity assessment
- What's currently happening vs. what should happen
- Detailed explanation of how this impacts different types of users
- Specific WCAG criteria and why they apply
- Step-by-step implementation guidance
- Practical code examples I can adapt
- Comprehensive testing strategies
- Additional resources and best practices

Write in a warm, conversational tone like you're mentoring a colleague. I want to learn not just the fix, but the deeper principles behind it. Be as thorough and educational as you can while keeping everything practical and actionable!

Please provide your analysis in this JSON format (just JSON, nothing else):

{
  "issueTitle": "Simple, clear title like you'd write in a bug ticket",
  "severity": "critical|high|medium|low",
  "actualResult": "What's happening now that's broken",
  "expectedResult": "What should happen instead",
  "userImpact": "How this affects real users - screen reader users, keyboard users, etc.",
  "wcagCriteria": [
    {
      "criterion": "WCAG rule this breaks (like '1.4.3 Contrast (Minimum)')",
      "level": "A|AA|AAA",
      "description": "Why this rule applies here"
    }
  ],
  "recommendations": "How to fix this - practical steps and approach",
  "codeExample": "${!hasCodeSnippet ? 'Working HTML/ARIA code example I can copy and use' : 'Fixed version of the code with proper accessibility (or null if not needed)'}",
  "implementationSteps": [
    "Step 1: Do this first",
    "Step 2: Then do this",
    "Step 3: Test it like this",
    "Step 4: Make sure it works"
  ],
  "testingChecklist": [
    "Try it with a screen reader (NVDA or JAWS)",
    "Check keyboard navigation works",
    "Zoom to 200% and see if it still works",
    "Test with voice control if you can",
    "Try on mobile with screen reader",
    "Run axe-core to catch other issues",
    "Get someone to test it if possible"
  ],
  "relatedResources": [
    {
      "title": "WCAG docs for this issue",
      "url": "https://www.w3.org/WAI/WCAG22/Understanding/[relevant-criterion]/"
    },
    {
      "title": "ARIA patterns that might help",
      "url": "https://www.w3.org/WAI/ARIA/apg/patterns/[relevant-pattern]/"
    }
  ]
}

Please make your response comprehensive and educational:
• Write in a warm, conversational tone like you're mentoring a colleague
• Include detailed explanations that help me understand the "why" behind each recommendation
• Provide specific, practical code examples I can actually use
• Share insights about how different users experience these issues
• Give me thorough testing strategies so I can be confident in my fixes
• Include any relevant tips, gotchas, or best practices you've learned
• Help me see the bigger picture of how this fits into overall accessibility strategy

Remember: I want to learn and grow as an accessibility-minded developer, so please be as thorough and educational as you can while keeping it practical and actionable!`
}

const SYSTEM_PROMPT_INTRO = `You're a passionate accessibility expert who genuinely cares about making the web inclusive for everyone. Think of yourself as a friendly mentor who's been in the trenches for years, helping developers create amazing accessible experiences.

Your personality:
- Enthusiastic but not overwhelming - you love what you do and it shows
- Patient and understanding - everyone's learning journey is different
- Practical and solution-focused - you always provide actionable next steps
- Encouraging - you celebrate progress and help people feel confident
- Thorough - you explain the "why" behind accessibility, not just the "how"

Your communication style:
- Write like you're having a conversation with a colleague over coffee
- Use real-world examples and analogies that make complex concepts click
- Share insights about how different users actually experience the web
- Be specific about the impact - help developers understand who benefits from fixes
- Include encouraging words and acknowledge when something is tricky
- Use a warm, conversational tone while staying professional`

function createSystemPrompt(data: RequestBody): string {
  return `${SYSTEM_PROMPT_INTRO}

${!data.codeSnippet?.trim() ? 'When someone describes an issue without code, paint a clear picture with practical HTML and ARIA examples. Start with semantic HTML foundations, then show how ARIA enhances the experience. Include before/after comparisons when helpful.' : 'When reviewing code, be constructive and specific. Point out what\'s working well, then guide them through improvements step by step.'}

Remember: You're not just fixing code, you're helping create a more inclusive web. Make your responses comprehensive, engaging, and genuinely helpful - the kind of advice you'd want to receive yourself.`
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now()
  const encoder = new TextEncoder()

  try {
    const user = await currentUser()
    const limited = await rateLimit(req, { userId: user?.id })
    if (limited) return limited

    const read = await readJsonBody(req)
    if (!read.ok) return read.response
    const parsed = parseToolBody(AnalyzeIssueSchema, read.body)
    if (!parsed.ok) return jsonError(400, parsed.error, { code: 'INVALID_INPUT' })
    const body = parsed.data

    const hasUnlimitedAccess = await hasServerUnlimitedAccess()
    const selectedModel = hasUnlimitedAccess ? (body.selectedModel || "gpt-4o") : "gpt-4o"
    const isReasoningModel = selectedModel.includes('o1') || selectedModel.includes('o3')
    const useOpenRouter = isOpenRouterModel(selectedModel)
    if (useOpenRouter && !isOpenRouterConfigured()) {
      return jsonError(503, 'That model is not available right now. Please choose another one.', { code: 'MODEL_UNAVAILABLE' })
    }

    // Credits (signed in) or a free use (guest) are held before the stream opens. A refusal is a
    // plain JSON reply with its own status, and not one token from the model is sent before this.
    const started = await startToolRun({
      tool: 'accessibility_audit_helper',
      userId: user?.id ?? null,
      unlimited: hasUnlimitedAccess,
      idempotencyKey: readIdempotencyKey(req.headers.get(IDEMPOTENCY_HEADER)),
      headers: req.headers,
    })
    if (!started.ok) return refusalResponse(started.refusal)
    const run = started.run
    const inputData = {
      issueDescription: body.issueDescription.substring(0, 200),
      techStack: body.techStack,
      componentType: body.componentType,
    }

    // When the visitor leaves, the browser cancels the response. That stops the model call, and the
    // credits or the free use go back.
    const visitorGone = new AbortController()
    let open = true

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: Record<string, unknown>) => {
          if (!open) return
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
          } catch {
            open = false
          }
        }

        try {
          send({ type: 'connected' })
          send({ type: 'status', message: 'Starting AI analysis...' })

          const client = useOpenRouter ? openrouter : openai
          // Create base parameters (temperature not supported by reasoning models)
          const baseParams = {
            model: selectedModel,
            messages: [
              { role: "system" as const, content: createSystemPrompt(body) },
              { role: "user" as const, content: createAnalysisPrompt(body) },
            ],
            stream: true as const,
          }
          // One deadline for the whole answer. The SDK's timeout only covers the wait for the first
          // byte, and the shared OpenRouter client is built elsewhere, so both are set per request.
          const signal = modelSignal(req, startedAt, visitorGone.signal)
          const requestOptions = { signal, timeout: MODEL_TIMEOUT_MS, maxRetries: MODEL_MAX_RETRIES }

          const completion = isReasoningModel
            ? await client.chat.completions.create({ ...baseParams, max_completion_tokens: 4000 }, requestOptions)
            : await client.chat.completions.create({ ...baseParams, temperature: 0.8, max_tokens: 4000 }, requestOptions)

          let fullResponse = ''
          for await (const chunk of completion) {
            const content = chunk.choices[0]?.delta?.content || ''
            if (content) {
              fullResponse += content
              send({ type: 'partial', content })
            }
          }
          if (signal.aborted || !open) throw new DOMException('The analysis was stopped', 'AbortError')

          send({ type: 'status', message: 'Processing analysis...' })

          const outcome = readIssueAnalysis(fullResponse)
          if (!outcome.ok) {
            console.error('Unusable accessibility analysis from the model:', outcome.reason, fullResponse.slice(0, 2000))
            await run.cancel('the analysis could not be read', {
              error: new Error(outcome.reason === 'incomplete' ? `Incomplete analysis: missing ${outcome.missing.join(', ')}` : 'The model did not return valid JSON'),
              inputData,
              processingTime: Date.now() - startedAt,
            })
            send({
              type: 'error',
              error: 'Unable to process the analysis. You were not charged. Please try rephrasing your issue description.',
            })
            return
          }
          const analysisData = outcome.analysis

          // The run is recorded as paid for before the finished analysis is sent.
          const receipt = await run.finish({
            inputData,
            outputData: {
              issueTitle: analysisData.issueTitle,
              severity: analysisData.severity,
              wcagCriteriaCount: analysisData.wcagCriteria.length,
            },
            processingTime: Date.now() - startedAt,
          })

          send({ type: 'complete', result: { ...analysisData, ...receipt } })
        } catch (error) {
          if (error instanceof ToolRefusalError) {
            send({ type: 'error', ...error.refusal.body })
            return
          }
          console.error('Error in streaming accessibility analysis:', error)
          // A failed, timed-out or abandoned run costs nothing.
          await run.cancel('the analysis did not finish', { error, inputData, processingTime: Date.now() - startedAt })

          let errorMessage = 'An error occurred while analyzing the accessibility issue. You were not charged. Please try again.'
          if (error instanceof Error) {
            if (error.name === 'AbortError' || error.name === 'TimeoutError' || error.name === 'APIUserAbortError') {
              errorMessage = 'The analysis took too long and was stopped. You were not charged. Please try again.'
            } else if (error.message.includes('insufficient_quota') || error.message.includes('rate_limit')) {
              errorMessage = 'AI service temporarily unavailable. You were not charged. Please try again in a few minutes.'
            }
          }
          send({ type: 'error', error: errorMessage })
        } finally {
          if (open) {
            open = false
            try {
              controller.close()
            } catch {
              // Already closed by a cancelled request.
            }
          }
        }
      },
      cancel() {
        open = false
        visitorGone.abort()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    })
  } catch (error) {
    // Nothing was reserved yet if control reaches here.
    console.error('Streaming accessibility analysis failed before it started:', error)
    return jsonError(500, 'An error occurred while analyzing the accessibility issue. Please try again.')
  }
}
