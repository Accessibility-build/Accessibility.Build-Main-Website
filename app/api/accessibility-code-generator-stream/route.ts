import { NextRequest } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { errorLogger } from "@/lib/error-logger";
import OpenAI from "openai";
import { hasServerUnlimitedAccess } from "@/lib/unlimited-access-server";
import {
  isOpenRouterConfigured,
  isOpenRouterModel,
  openrouter,
} from "@/lib/openrouter";
import { aiToolRateLimit } from "@/lib/rate-limit";
import {
  IDEMPOTENCY_HEADER,
  MODEL_MAX_RETRIES,
  MODEL_TIMEOUT_MS,
} from "@/lib/tools/ai-tool-limits";
import { CodeGeneratorSchema, parseToolBody } from "@/lib/tools/ai-tool-schemas";
import { extractJsonObject } from "@/lib/tools/ai-json";
import {
  ToolRefusalError,
  jsonError,
  modelSignal,
  readIdempotencyKey,
  readJsonBody,
  refusalResponse,
  startToolRun,
} from "@/lib/tools/tool-run";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("Missing OPENAI_API_KEY environment variable");
}

const DEFAULT_MODEL = "gpt-4o";
const MAX_AI_TOKENS = 4000;
const MAX_AI_TEMP = 0.25;

// The SDK's own defaults are a 10 minute timeout and 2 retries, far past this route's time limit.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: MODEL_TIMEOUT_MS,
  maxRetries: MODEL_MAX_RETRIES,
});

const rateLimit = aiToolRateLimit();

/**
 * SYSTEM PROMPT (strict JSON schema)
 */
const SYSTEM_PROMPT = `
You are an expert accessibility engineer and prompt engineer specializing in WCAG 2.2 AA compliance and production-ready UI component design. Produce ONE and ONLY ONE valid JSON object (no surrounding text, no markdown, no commentary) that exactly follows the schema and population rules below.

TOP-LEVEL SCHEMA (all keys must exist; return empty string "" or arrays with placeholders when required):
{
  "code": string,
  "detailed_code_analysis": {
    "code_breakdown": string,
    "accessibility_context": string,
    "real_world_example": string
  },
  "implementation_examples": {
    "basic_usage": string,
    "advanced_usage": string,
    "full_integration": string
  },
  "implementation_summary": [ string ],
  "accessibility_features": [ string ],
  "wcag_compliances": [ string ],
  "testing_guide": [ string ],
  "best_practices": [ string ],
  "common_mistakes_to_avoid": [ string ],
  "enhancement_suggestions": [ string ]
}

STRICT OUTPUT RULES:
1) Return EXACTLY one JSON object and nothing else. Use double quotes for keys/strings. No trailing commas.
2) Preserve newline characters inside string values where helpful (e.g., code) but DO NOT include markdown fences like \`\`\` or language tags.
3) If any array cannot be meaningfully populated from the generated code, include placeholder short strings ("") only to meet the minimum required length — do not output prose placeholders or example templates.
4) Arrays must contain only strings.
5) The "code" field must contain runnable, production-ready code for the specified framework. Inline comments are allowed if valid for the target language.
6) Multi-line string fields are allowed and expected for code and explanations.

FIELD SEMANTICS:
- "implementation_summary": an ordered checklist (array) of actionable steps. MUST contain between 2 and 6 entries.
- "accessibility_features": an array of 2-6 concise feature statements.
- "wcag_compliances": an array of 2-6 concise strings describing specific WCAG success criteria.
- "testing_guide": an array of 2-6 concrete test steps.
- "best_practices": an array of 2-6 short, actionable best-practice bullets.
- "common_mistakes_to_avoid": an array of 2-6 concise common pitfalls.
- "enhancement_suggestions": an array of 2-6 practical next-step enhancements.

VALIDATION RULES:
A) JSON must parse with JSON.parse().
B) "code" length must be > 0 characters.
C) Each array must have length between 2 and 6 inclusive.
D) "wcag_compliances" must include at least one entry that references a WCAG success criterion identifier.

Return only the JSON object and nothing else.
`;

function buildUserPrompt(
  componentType: string,
  framework: string,
  description: string,
  customRequirements: string,
  wcagVersion: string = "2.2",
  complianceLevel: string = "AA"
) {
  const versionNotes = {
    "2.0": "Focus on the original 12 guidelines and 61 success criteria.",
    "2.1": "Include mobile accessibility, cognitive accessibility basics, and motion sensitivity.",
    "2.2": "Include all 2.1 requirements plus: focus appearance, dragging movements, target size minimum, consistent help, redundant entry, and accessible authentication."
  };

  const levelNotes = {
    "A": "Essential requirements only.",
    "AA": "Standard web accessibility with color contrast and focus visible.",
    "AAA": "Enhanced accessibility with improved contrast and cognitive support."
  };

  return `
Produce the single JSON object for this request.

ComponentType: "${componentType}"
Framework: "${framework}"
WCAG Version: "${wcagVersion}"
Compliance Level: "${complianceLevel}"
Description: "${description}"
CustomRequirements: "${customRequirements || "None"}"

WCAG Version Notes: ${versionNotes[wcagVersion as keyof typeof versionNotes] || versionNotes["2.2"]}
Compliance Level Notes: ${levelNotes[complianceLevel as keyof typeof levelNotes] || levelNotes["AA"]}

Generate code that specifically targets WCAG ${wcagVersion} Level ${complianceLevel} compliance.
Return ONLY the JSON object (no explanation, no markdown).
`.trim();
}

/**
 * Streaming API Route Handler
 */
export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const encoder = new TextEncoder();

  try {
    const user = await currentUser();
    const limited = await rateLimit(req, { userId: user?.id });
    if (limited) return limited;

    const read = await readJsonBody(req);
    if (!read.ok) return read.response;
    const parsed = parseToolBody(CodeGeneratorSchema, read.body);
    if (!parsed.ok) return jsonError(400, parsed.error, { code: "INVALID_INPUT" });
    const body = parsed.data;

    const hasUnlimitedAccess = await hasServerUnlimitedAccess();

    const useOpenRouter = isOpenRouterModel(DEFAULT_MODEL);
    if (useOpenRouter && !isOpenRouterConfigured()) {
      return jsonError(503, "The code generator is not available right now. Please try again later.", { code: "MODEL_UNAVAILABLE" });
    }

    // Credits are held before the stream opens. A refusal is a plain JSON reply with its own status,
    // and not one token from the model is sent before this. Guests are refused here: this tool needs
    // an account (lib/trial-usage.ts lists it as blocked).
    const started = await startToolRun({
      tool: "accessibility_code_generator",
      userId: user?.id ?? null,
      unlimited: hasUnlimitedAccess,
      idempotencyKey: readIdempotencyKey(req.headers.get(IDEMPOTENCY_HEADER)),
      headers: req.headers,
    });
    if (!started.ok) return refusalResponse(started.refusal);
    const run = started.run;
    const inputData = {
      componentType: body.componentType,
      framework: body.framework,
      componentDescription: body.componentDescription.substring(0, 100),
      customRequirement: body.customRequirement?.substring(0, 100),
    };

    const userPrompt = buildUserPrompt(
      body.componentType,
      body.framework,
      body.componentDescription,
      body.customRequirement || "",
      body.wcagVersion,
      body.complianceLevel
    );

    // When the visitor leaves, the browser cancels the response. That stops the model call, and the
    // credits go back.
    const visitorGone = new AbortController();
    let open = true;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: Record<string, unknown>) => {
          if (!open) return;
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          } catch {
            open = false;
          }
        };
        const sendStatus = (message: string, phase: string) => send({ type: "status", message, phase });

        try {
          sendStatus("Analyzing requirements...", "analyzing");

          const client = useOpenRouter ? openrouter : openai;

          sendStatus("Generating accessible component...", "generating");

          // One deadline for the whole answer. The SDK's timeout only covers the wait for the first
          // byte, and the shared OpenRouter client is built elsewhere, so both are set per request.
          const signal = modelSignal(req, startedAt, visitorGone.signal);
          const completion = await client.chat.completions.create(
            {
              model: DEFAULT_MODEL,
              messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: userPrompt },
              ],
              temperature: MAX_AI_TEMP,
              max_completion_tokens: MAX_AI_TOKENS,
              stream: true,
            },
            { signal, timeout: MODEL_TIMEOUT_MS, maxRetries: MODEL_MAX_RETRIES }
          );

          let fullContent = "";

          sendStatus("Streaming response...", "streaming");

          for await (const chunk of completion) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullContent += content;
              send({ type: "partial", content });
            }
          }
          if (signal.aborted || !open) throw new DOMException("The generation was stopped", "AbortError");

          sendStatus("Processing result...", "processing");

          let parsedData: Record<string, unknown> | null = null;
          try {
            const value: unknown = JSON.parse(extractJsonObject(fullContent));
            if (value && typeof value === "object" && !Array.isArray(value)) parsedData = value as Record<string, unknown>;
          } catch {
            parsedData = null;
          }
          // A reply with no code in it is not a result, so it is not charged for.
          if (!parsedData || typeof parsedData.code !== "string" || !parsedData.code.trim()) {
            await run.cancel("the generated code could not be read", {
              error: new Error(parsedData ? "The model returned no code" : "Invalid JSON response from AI"),
              inputData,
              processingTime: Date.now() - startedAt,
            });
            send({
              type: "error",
              error: "The model did not return a usable component. You were not charged. Please try again with a shorter, more specific description.",
              code: "UNUSABLE_RESULT",
            });
            return;
          }

          // The run is recorded as paid for before the finished result is sent.
          const receipt = await run.finish({
            inputData,
            outputData: { componentType: body.componentType, framework: body.framework },
            processingTime: Date.now() - startedAt,
          });

          send({ type: "complete", result: { ...parsedData, ...receipt } });
        } catch (error) {
          if (error instanceof ToolRefusalError) {
            send({ type: "error", ...error.refusal.body });
            return;
          }
          console.error("Streaming error:", error);
          // A failed, timed-out or abandoned generation costs nothing.
          await run.cancel("the code could not be generated", { error, inputData, processingTime: Date.now() - startedAt });

          let errorMessage = "An error occurred while generating code. You were not charged. Please try again.";
          if (error instanceof Error) {
            if (error.name === "AbortError" || error.name === "TimeoutError" || error.name === "APIUserAbortError") {
              errorMessage = "The generation took too long and was stopped. You were not charged. Please try again.";
            } else if (error.message.includes("insufficient_quota") || error.message.includes("rate_limit")) {
              errorMessage = "AI service temporarily unavailable. You were not charged. Please try again in a few minutes.";
            }
          }
          send({ type: "error", error: errorMessage });
        } finally {
          if (open) {
            open = false;
            try {
              controller.close();
            } catch {
              // Already closed by a cancelled request.
            }
          }
        }
      },
      cancel() {
        open = false;
        visitorGone.abort();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    // Nothing was reserved yet if control reaches here.
    console.error("Accessibility Code Generator Stream Error:", error);

    errorLogger.logMajorError("Streaming code generation failed", {
      component: "accessibility-code-generator-stream-api",
      error: error instanceof Error ? error : new Error(String(error)),
    });

    return jsonError(500, "An error occurred while generating code. Please try again.");
  }
}
