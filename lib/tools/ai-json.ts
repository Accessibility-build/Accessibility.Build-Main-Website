/**
 * Reading the JSON a model was asked to return. Shared by the streaming and non-streaming routes of
 * each tool, so both accept and reject exactly the same replies.
 */

/** Pulls the JSON object out of a reply that may be wrapped in a markdown code fence. */
export function extractJsonObject(text: string): string {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/)
  return fenced ? fenced[1] : trimmed
}

const ANALYSIS_FIELDS = [
  "issueTitle",
  "severity",
  "actualResult",
  "expectedResult",
  "userImpact",
  "wcagCriteria",
  "recommendations",
  "implementationSteps",
  "testingChecklist",
] as const
const SEVERITIES = ["critical", "high", "medium", "low"]

export interface IssueAnalysis {
  issueTitle: string
  severity: "critical" | "high" | "medium" | "low"
  actualResult: string
  expectedResult: string
  userImpact: string
  wcagCriteria: unknown[]
  recommendations: string
  implementationSteps: unknown[]
  testingChecklist: unknown[]
  relatedResources: unknown[]
  [key: string]: unknown
}

export type IssueAnalysisResult = { ok: true; analysis: IssueAnalysis } | { ok: false; reason: "not_json" } | { ok: false; reason: "incomplete"; missing: string[] }

/** Parses and tidies the Audit Helper's reply: required fields present, lists really lists, a known severity. */
export function readIssueAnalysis(text: string): IssueAnalysisResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(extractJsonObject(text))
  } catch {
    return { ok: false, reason: "not_json" }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, reason: "not_json" }
  const data = parsed as Record<string, unknown>
  const missing = ANALYSIS_FIELDS.filter((field) => !data[field])
  if (missing.length > 0) return { ok: false, reason: "incomplete", missing: [...missing] }
  for (const list of ["wcagCriteria", "implementationSteps", "testingChecklist", "relatedResources"]) {
    if (!Array.isArray(data[list])) data[list] = []
  }
  if (typeof data.severity !== "string" || !SEVERITIES.includes(data.severity)) data.severity = "medium"
  return { ok: true, analysis: data as IssueAnalysis }
}
