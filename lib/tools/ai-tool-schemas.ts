import { z } from "zod"
import { AI_TOOL_LIMITS, UPLOAD_BODY_LIMIT_BYTES } from "./ai-tool-limits"

/**
 * Request bodies of the AI tool routes. Every free-text field has a hard cap, because each one ends
 * up inside a model prompt that is paid for by the character.
 */

const number = (value: number) => value.toLocaleString("en-US")

/** A required block of text: trimmed, not empty, at most `max` characters. */
function requiredText(label: string, max: number) {
  return z
    .string({ required_error: `${label} is required.`, invalid_type_error: `${label} must be text.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} is too long. Please keep it under ${number(max)} characters.`)
}

/** Optional text: null, undefined and blank all mean "not given". */
function optionalText(label: string, max: number) {
  return z.preprocess(
    (value) => (value === null || value === undefined ? undefined : value),
    z
      .string({ invalid_type_error: `${label} must be text.` })
      .max(max, `${label} is too long. Please keep it under ${number(max)} characters.`)
      .transform((value) => (value.trim() ? value : undefined))
      .optional(),
  )
}

/** POST /api/analyze-accessibility-issue and its streaming twin. */
export const AnalyzeIssueSchema = z.object({
  issueDescription: requiredText("The issue description", AI_TOOL_LIMITS.description),
  codeSnippet: optionalText("The code snippet", AI_TOOL_LIMITS.code),
  techStack: optionalText("The tech stack", AI_TOOL_LIMITS.option),
  componentType: optionalText("The component type", AI_TOOL_LIMITS.option),
  selectedModel: optionalText("The model name", AI_TOOL_LIMITS.option),
})
export type AnalyzeIssueInput = z.infer<typeof AnalyzeIssueSchema>

/** POST /api/accessibility-code-generator and its streaming twin. */
export const CodeGeneratorSchema = z.object({
  componentType: requiredText("The component type", AI_TOOL_LIMITS.option),
  framework: requiredText("The framework", AI_TOOL_LIMITS.option),
  wcagVersion: z.enum(["2.0", "2.1", "2.2"], { errorMap: () => ({ message: "Choose WCAG 2.0, 2.1 or 2.2." }) }).optional().default("2.2"),
  complianceLevel: z.enum(["A", "AA", "AAA"], { errorMap: () => ({ message: "Choose level A, AA or AAA." }) }).optional().default("AA"),
  componentDescription: requiredText("The component description", AI_TOOL_LIMITS.description),
  customRequirement: optionalText("The custom requirements", AI_TOOL_LIMITS.description),
})
export type CodeGeneratorInput = z.infer<typeof CodeGeneratorSchema>

/** POST /api/tools/pdf-accessibility-checker. The size the client declares is never read. */
export const PdfCheckSchema = z.object({
  fileData: z
    .string({ required_error: "Please upload a PDF file.", invalid_type_error: "Please upload a PDF file." })
    .min(1, "Please upload a PDF file.")
    .max(UPLOAD_BODY_LIMIT_BYTES, "That PDF is too large to check here."),
  fileName: requiredText("The file name", AI_TOOL_LIMITS.fileName),
})
export type PdfCheckInput = z.infer<typeof PdfCheckSchema>

/** POST /api/generate-alt-text. */
export const AltTextSchema = z.object({
  imageUrl: z
    .string({ required_error: "Image is required. Please upload an image or provide a valid image URL.", invalid_type_error: "Image is required. Please upload an image or provide a valid image URL." })
    .min(1, "Image is required. Please upload an image or provide a valid image URL.")
    .max(UPLOAD_BODY_LIMIT_BYTES, "That image is too large to upload."),
  context: optionalText("The surrounding text", AI_TOOL_LIMITS.code),
  currentAlt: optionalText("The current alt text", AI_TOOL_LIMITS.description),
  linkPurpose: optionalText("The link purpose", AI_TOOL_LIMITS.description),
  onlyContentOfControl: z.boolean().optional(),
  lengthPreference: z.enum(["short", "medium", "long", "comprehensive", "custom"]).optional().default("medium"),
  targetWordCount: z.coerce.number().int().min(5).max(1000).optional().default(40),
  language: z.string().max(20).optional().default("en"),
  style: z.string().max(40).optional().default("default"),
})
export type AltTextInput = z.infer<typeof AltTextSchema>

/** The first problem in a failed parse, as one sentence a person can act on. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message || "That request could not be read. Please check the form and try again."
}

export type ParsedBody<T> = { ok: true; data: T } | { ok: false; error: string }

/** Validates an already-decoded JSON body. Anything that is not an object fails with a plain message. */
export function parseToolBody<Schema extends z.ZodTypeAny>(schema: Schema, body: unknown): ParsedBody<z.infer<Schema>> {
  const result = schema.safeParse(body)
  if (result.success) return { ok: true, data: result.data }
  return { ok: false, error: firstIssue(result.error) }
}

/**
 * Keeps a file name safe to quote inside a prompt: no control characters, quotes or line breaks, and
 * no longer than the cap. The name is shown to a model, never used as a path.
 */
export function promptSafeFileName(name: string): string {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/["'`\\]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, AI_TOOL_LIMITS.fileName)
  return cleaned || "document.pdf"
}
