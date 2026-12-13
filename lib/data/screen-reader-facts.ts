// Screen reader usage figures for prose on guide pages, derived from the dataset
// behind /research/screen-reader-survey-2026 so the two cannot disagree.
//
// Source: lib/data/screen-reader-survey-2026.json (WebAIM Screen Reader User
// Survey #11, July to August 2026). Figures are © WebAIM; pages that print them
// must credit WebAIM and link to the survey (see ./webaim-licence.ts).
//
// Server components only: the JSON is about 70 KB, so do not import this file
// from a "use client" component. Pass the value down as a prop instead.
//
// No em or en dashes in any string.

import survey from "./screen-reader-survey-2026.json"

type SurveyRow = { response: string; percent: number }

function survey11Percent(questionId: string, response: string): number {
  const question = (survey.questions as unknown as { id: string; survey11?: SurveyRow[] }[]).find(
    (q) => q.id === questionId,
  )
  const row = question?.survey11?.find((r) => r.response === response)
  if (!row) {
    throw new Error(`screen-reader-facts: no "${response}" row for "${questionId}" in survey #11`)
  }
  return row.percent
}

const jaws = survey11Percent("primaryScreenReader", "JAWS")
const nvda = survey11Percent("primaryScreenReader", "NVDA")

export const PRIMARY_SCREEN_READER = {
  /** 55.0 */
  jawsPercent: jaws,
  /** "55.0%" */
  jawsLabel: `${jaws.toFixed(1)}%`,
  /** 32.9 */
  nvdaPercent: nvda,
  /** "32.9%" */
  nvdaLabel: `${nvda.toFixed(1)}%`,
  surveyName: survey.surveys.survey11.name,
  surveyUrl: survey.surveys.survey11.url,
  surveyPeriod: survey.surveys.survey11.surveyPeriod,
  sourceRoute: "/research/screen-reader-survey-2026",
  sourceLabel: "Screen reader survey 2026: what changed",
  /** One sentence that can stand alone. */
  sentence: `In WebAIM's Screen Reader User Survey #11 (${survey.surveys.survey11.surveyPeriod}), ${jaws.toFixed(1)}% of respondents named JAWS as their primary desktop screen reader and ${nvda.toFixed(1)}% named NVDA.`,
} as const
