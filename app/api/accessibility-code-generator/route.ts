import { NextRequest, NextResponse } from "next/server";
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
  isAbort,
  jsonError,
  modelSignal,
  readIdempotencyKey,
  readJsonBody,
  refusalResponse,
  startToolRun,
  type TrialReceipt,
} from "@/lib/tools/tool-run";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("Missing OPENAI_API_KEY environment variable");
}

const DEFAULT_MODEL = "gpt-4o";
const MAX_AI_TOKENS = 4000; // model token limit (tune as needed)
const MAX_AI_TEMP = 0.25; // model temprature (tune as needed)

// The SDK's own defaults are a 10 minute timeout and 2 retries, far past this route's time limit.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: MODEL_TIMEOUT_MS,
  maxRetries: MODEL_MAX_RETRIES,
});

const rateLimit = aiToolRateLimit();

interface ResponseBody {
  code: string;
  detailed_code_analysis: {
    code_breakdown: string;
    accessibility_context: string;
    real_world_example: string;
  };
  implementation_examples: {
    basic_usage: string;
    advanced_usage: string;
    full_integration: string;
  };
  implementation_summary: [string];
  accessibility_features: [string];
  wcag_compliances: [string];
  testing_guide: [string];
  best_practices: [string];
  common_mistakes_to_avoid: [string];
  enhancement_suggestions: [string];
  creditsUsed: number;
  remainingCredits: number;
  unlimitedAccess?: boolean;
  /** Never set today: guests cannot run this tool. Kept so the shape matches the other AI tools. */
  trialStatus?: TrialReceipt;
}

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
5) The “code” field must contain runnable, production-ready code for the specified framework. Inline comments are allowed if valid for the target language.
6) Multi-line string fields are allowed and expected for code and explanations.

FIELD SEMANTICS (model must generate these dynamically from the produced code — DO NOT echo or reuse example items the developer previously supplied):
- "implementation_summary": an ordered checklist (array) of actionable steps (imperative sentences) required to integrate, configure, and maintain the generated component in a real project (installation, theming, focus styles, validation hooks, testing/CI, monitoring/analytics where relevant). MUST contain between 2 and 6 entries.
- "accessibility_features": an array of 2-6 concise feature statements that describe accessibility behaviors implemented in the code (e.g., focus management, ARIA usage, live regions, high-contrast tokens). Derive these from the actual code you output.
- "wcag_compliances": an array of 2-6 concise strings describing specific WCAG 2.2 success criteria addressed by this code and a short justification (e.g., "2.1.1 Keyboard — all interactive controls operable by keyboard"). Derive these directly from code and analysis.
- "testing_guide": an array of 2-6 concrete test steps or recipes (manual and automated) tailored to the generated code (keyboard sequences, screen reader checks, Axe/Lighthouse assertions, expected outcomes). Each entry should be a single actionable test step or short test recipe.
- "best_practices": an array of 2-6 short, actionable best-practice bullets applied or recommended for this component (semantic HTML first, ARIA only when required, design tokens for contrast, etc.). Derive from decisions in code.
- "common_mistakes_to_avoid": an array of 2-6 concise common pitfalls directly relevant to this component and how to avoid them (e.g., using non-semantic elements without role, removing focus styles). Derive from code and likely misuse scenarios.
- "enhancement_suggestions": an array of 2-6 practical next-step enhancements (progressive enhancement, CI accessibility tests, high-contrast mode, localization/RTL support, etc.) relevant to this implementation.

POPULATION RULES & FORMATTING:
- For each of the arrays above, generate between 2 and 6 items. If fewer than 2 substantive items apply, pad with empty-string entries ("") until you reach 2. Never return more than 6 items — if more apply, select the 2-6 most relevant.
- Items must be concise (one sentence or short phrase) and actionable — suitable for display in a developer UI and for programmatic consumption.
- Do not include the example items the user previously provided; you should *understand* them and generate new items based on the generated code, not echo them verbatim.
- For "wcag_compliances" prefer a small identifier plus short justification (e.g., "1.4.3 Contrast (Minimum) — color tokens ensure 4.5:1 for normal text").
- For "testing_guide" include expected outcomes and the tool or method (e.g., "Keyboard: Tab through controls — focus order logical; expected: focus moves in meaningful sequence.").

VALIDATION RULES (model MUST enforce before returning):
A) JSON must parse with JSON.parse().
B) "code" length must be > 0 characters.
C) Each of these arrays must have length between 2 and 6 inclusive:
   - implementation_summary
   - accessibility_features
   - wcag_compliances
   - testing_guide
   - best_practices
   - common_mistakes_to_avoid
   - enhancement_suggestions
D) "wcag_compliances" must include at least one entry that references a WCAG 2.2 success criterion identifier.

FAILURE / RECOVERY SCHEMA:
If ANY validation fails, return a valid JSON object following the same top-level schema with these specifics:
- "code": ""
- "detailed_code_analysis": { "code_breakdown": "", "accessibility_context": "", "real_world_example": "" }
- "implementation_examples": { "basic_usage": "", "advanced_usage": "", "full_integration": "" }
- For each constrained array above, return an array that meets the length constraints by using empty-string placeholders if necessary (e.g., ["", ""]).

ADDITIONAL RULES:
- Do not output PII or external URLs.
- Ensure keyboard behaviors and focus management are present in both code and documentation fields where appropriate.
- Return only the JSON object and nothing else.
`;

/**
 * Build user prompt for a specific request instance
 */
function buildUserPrompt(
  componentType: string,
  framework: string,
  description: string,
  customRequirements: string,
  wcagVersion: string = "2.2",
  complianceLevel: string = "AA"
) {
  // Version-specific guidance
  const versionNotes = {
    "2.0": "Focus on the original 12 guidelines and 61 success criteria. No mobile-specific or cognitive accessibility criteria.",
    "2.1": "Include mobile accessibility (orientation, touch targets), cognitive accessibility basics, and motion sensitivity requirements.",
    "2.2": "Include all 2.1 requirements plus: focus appearance (2.4.11, 2.4.13), dragging movements (2.5.7), target size minimum (2.5.8), consistent help (3.2.6), redundant entry (3.3.7), and accessible authentication (3.3.8, 3.3.9)."
  };

  const levelNotes = {
    "A": "Essential requirements only. Focus on basic keyboard accessibility, text alternatives, and fundamental navigation.",
    "AA": "Standard web accessibility. Include all Level A plus: color contrast (4.5:1 for text), resize text, focus visible, consistent navigation, and error identification.",
    "AAA": "Enhanced accessibility. Include all AA plus: enhanced contrast (7:1), sign language, extended audio description, and more cognitive support."
  };

  return `
Produce the single JSON object described in the system prompt for this request.

ComponentType: "${componentType}"
Framework: "${framework}"
WCAG Version: "${wcagVersion}"
Compliance Level: "${complianceLevel}"
Description: "${description}"
CustomRequirements: "${customRequirements || "None"}"

WCAG Version Notes (${wcagVersion}): ${versionNotes[wcagVersion as keyof typeof versionNotes] || versionNotes["2.2"]}

Compliance Level Notes (${complianceLevel}): ${levelNotes[complianceLevel as keyof typeof levelNotes] || levelNotes["AA"]}

Important:
- Generate code that specifically targets WCAG ${wcagVersion} Level ${complianceLevel} compliance.
- Include ARIA attributes and accessibility features appropriate for the specified compliance level.
- Dynamically generate the listed arrays from the produced code and analysis.
- For these arrays, generate between 2 and 6 items each: implementation_summary, accessibility_features, wcag_compliances, testing_guide, best_practices, common_mistakes_to_avoid, enhancement_suggestions.
- If fewer than 2 meaningful items apply for any array, pad that array with empty-string placeholders ("") up to 2 items; do not exceed 6 items.
- Ensure each wcag_compliances entry references a WCAG ${wcagVersion} success criterion identifier and short justification.
- For Level ${complianceLevel}, prioritize success criteria at that level and below.
- Validate locally (as described in the system prompt) that the JSON is syntactically correct and that all constraints are satisfied before returning. If validation fails, return the required recovery JSON as specified.

Return ONLY the JSON object (no explanation, no markdown).
`.trim();
}

/**
 * Validate AI output against the constraints defined in the prompt.
 * Returns an object { ok: boolean, reason?: string }.
 */
function validateAiOutput(aiResponse: any): { ok: boolean; reason?: string } {
  const requiredTopLevelKeys = [
    "code",
    "detailed_code_analysis",
    "implementation_examples",
    "implementation_summary",
    "accessibility_features",
    "wcag_compliances",
    "testing_guide",
    "best_practices",
    "common_mistakes_to_avoid",
    "enhancement_suggestions",
  ];

  // basic presence checks
  for (const key of requiredTopLevelKeys) {
    if (!(key in aiResponse)) {
      return { ok: false, reason: `missing_top_level_key:${key}` };
    }
  }

  // code length
  if (
    typeof aiResponse.code !== "string" ||
    aiResponse.code.trim().length == 0
  ) {
    return { ok: false, reason: "code_too_short" };
  }

  // arrays that must be 2-6 in length
  const arrayKeys = [
    "implementation_summary",
    "accessibility_features",
    "wcag_compliances",
    "testing_guide",
    "best_practices",
    "common_mistakes_to_avoid",
    "enhancement_suggestions",
  ];

  for (const k of arrayKeys) {
    if (!Array.isArray(aiResponse[k])) {
      return { ok: false, reason: `not_array:${k}` };
    }
    if (aiResponse[k].length < 2) {
      return { ok: false, reason: `array_too_short:${k}` };
    }
    if (aiResponse[k].length > 6) {
      return { ok: false, reason: `array_too_long:${k}` };
    }
    // ensure items are strings
    for (const item of aiResponse[k]) {
      if (typeof item !== "string") {
        return { ok: false, reason: `array_item_not_string:${k}` };
      }
    }
  }

  // wcag_compliances must include at least one entry referencing a WCAG-style identifier (e.g., "1.4.3" or "2.1.1")
  const wcagMentioned = aiResponse.wcag_compliances.some((entry: string) =>
    /\d+\.\d+(\.\d+)?/.test(entry)
  );
  if (!wcagMentioned) {
    return { ok: false, reason: "wcag_identifier_missing" };
  }

  // detailed_code_analysis structure checks
  if (
    !aiResponse.detailed_code_analysis ||
    typeof aiResponse.detailed_code_analysis.code_breakdown !== "string" ||
    typeof aiResponse.detailed_code_analysis.accessibility_context !==
      "string" ||
    typeof aiResponse.detailed_code_analysis.real_world_example !== "string"
  ) {
    return { ok: false, reason: "invalid_detailed_code_analysis" };
  }

  // implementation_examples structure checks
  if (
    !aiResponse.implementation_examples ||
    typeof aiResponse.implementation_examples.basic_usage !== "string" ||
    typeof aiResponse.implementation_examples.advanced_usage !== "string" ||
    typeof aiResponse.implementation_examples.full_integration !== "string"
  ) {
    return { ok: false, reason: "invalid_implementation_examples" };
  }

  return { ok: true };
}

/**
 * API Route Handler
 * Credits are reserved before the model is called and settled once a usable component comes back.
 * A reply that is not valid JSON, or fails validateAiOutput, is refunded and answered with an error.
 */
export async function POST(req: NextRequest) {
  const startedAt = Date.now();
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

    // Credits are held before the model is asked for anything. Guests are refused here: this tool
    // needs an account (lib/trial-usage.ts lists it as blocked).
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

    try {
      const userPrompt = buildUserPrompt(
        body.componentType,
        body.framework,
        body.componentDescription,
        body.customRequirement || "",
        body.wcagVersion,
        body.complianceLevel
      );

      const client = useOpenRouter ? openrouter : openai;
      const completion = await client.chat.completions.create(
        {
          model: DEFAULT_MODEL,
          messages: [
            { role: "system" as const, content: SYSTEM_PROMPT },
            { role: "user" as const, content: userPrompt },
          ],
          temperature: MAX_AI_TEMP,
          max_completion_tokens: MAX_AI_TOKENS,
        },
        // The shared OpenRouter client is built elsewhere, so the limits are also set per request.
        { signal: modelSignal(req, startedAt), timeout: MODEL_TIMEOUT_MS, maxRetries: MODEL_MAX_RETRIES }
      );

      const responseText = completion.choices[0]?.message?.content?.trim();
      if (!responseText) {
        throw new Error("No response from AI model");
      }

      let parsedData: any;
      try {
        parsedData = JSON.parse(extractJsonObject(responseText));
      } catch (err) {
        errorLogger.logMinorError("AI returned invalid JSON", {
          component: "generate-accessible-code-api",
          userId: user?.id ?? "unknown",
          error: String(err),
          rawResponse: responseText,
        });
        throw new Error("Invalid response format: the model did not return JSON");
      }

      const validationResult = validateAiOutput(parsedData);
      if (!validationResult.ok) {
        errorLogger.logMinorError("AI output failed server validation", {
          component: "generate-accessible-code-api",
          userId: user?.id ?? "unknown",
          validationReason: validationResult.reason,
          rawParsedPreview: JSON.stringify(parsedData),
        });
        throw new Error(`Invalid response format: ${validationResult.reason}`);
      }

      // The run is recorded as paid for before the answer leaves the server.
      const receipt = await run.finish({
        inputData,
        outputData: { componentType: body.componentType, framework: body.framework },
        processingTime: Date.now() - startedAt,
      });

      const result: ResponseBody = { ...parsedData, ...receipt };
      return NextResponse.json(result);
    } catch (error) {
      if (error instanceof ToolRefusalError) return refusalResponse(error.refusal);
      console.error("Accessibility Code Generator Error:", error);
      // The credits go back: a failed, timed-out or unusable generation costs nothing.
      await run.cancel("the code could not be generated", { error, inputData, processingTime: Date.now() - startedAt });

      errorLogger.logMajorError("Accessibility code generation failed", {
        component: "accessibility-code-generator-api",
        userId: user?.id || "unknown",
        error: error instanceof Error ? error : new Error(String(error)),
      });

      if (isAbort(error)) {
        return jsonError(504, "The generation took too long and was stopped. You were not charged. Please try again.", { code: "TIMEOUT" });
      }
      if (error instanceof Error) {
        if (error.message.includes("insufficient_quota") || error.message.includes("rate_limit")) {
          return jsonError(503, "AI service temporarily unavailable. You were not charged. Please try again in a few minutes.");
        }
        if (error.message.includes("No response from AI model") || error.message.includes("Invalid response format")) {
          return jsonError(
            422,
            "The model did not return a usable component. You were not charged. Please try again with a shorter, more specific description.",
            { code: "UNUSABLE_RESULT" }
          );
        }
      }
      return jsonError(500, "An error occurred while generating accessible component code. You were not charged. Please try again.");
    }
  } catch (error) {
    // Nothing was reserved yet if control reaches here.
    console.error("Accessibility code generation failed before it started:", error);
    return jsonError(500, "An error occurred while generating accessible component code. Please try again.");
  }
}
