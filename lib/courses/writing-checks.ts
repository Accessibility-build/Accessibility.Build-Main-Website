// What the alt text and link text tools look for in a learner's answer. Pure, so that good and poor answers
// can be tested without a browser: scripts/courses/test-writing-checks.mjs. Words are matched whole, because
// "comparison" contains "ris" and "group" ends in "up".

export interface AltTextRules {
  decorative: boolean
  /** Each needs at least one match in the lower-case answer. */
  must: Array<{ label: string; any: RegExp }>
  avoid?: Array<{ label: string; re: RegExp }>
  maxLength: number
  model: string
}

export type AltTextScenario = "entrance" | "decorative" | "icon-link" | "chart" | "logo"

/** The chart: online bookings went from 1,200 in January to 1,800 in April, with a data table after it. */
const POINTS_TO_TABLE = [
  /\b(table|figures|numbers|data|details|values)\b.*\b(below|follows?|following|next|after|underneath)\b/,
  /\b(see|in|check|read|view|refer to|use) (an? |the |this |our )?((full|complete|data|accompanying|monthly|detailed) )*table\b/,
  /\btable (has|gives|lists|shows|contains|includes|provides|with)\b/,
]
/** Says the opposite: the rise is denied, bookings fall, or the high point is put in January. */
const WRONG_FINDING = [
  /\b(not|no|never|without|(did|does|do|has|have)n['’]t)( an?)? (rise|rose|risen|rising|increas\w*|gr[eo]w\w*|climb\w*|jump\w*|improv\w*|go(ne)? up)\b/,
  /(?<!\b(?:not|no|none|never|without|(?:did|does|do|has|have|had)n['’]t)(?: (?!but\b|and\b|then\b|instead\b)[\w’']+){0,3} )\b(fell|fall(s|en|ing)|dropp(ed|ing)|drops|declin(es?|ed|ing)|decreas(es?|ed|ing))\b/,
  /\b(higher|highest|more|most|bigger|biggest|larger|largest|greater|greatest|peak(s|ed)?)( (?!than\b)\w+){0,2} in january\b/,
]
const NOT_BETWEEN = "((?!\\b(january|february|march|lowest|fewest|least)\\b).)*"
const MOST = "\\b(highest|most|biggest|largest|greatest|peak(s|ed)?)\\b"
const FINDING = [
  /\b(rose|risen|rises?|rising|increas(e|es|ed|ing)|gr[eo]w(s|n|ing|th)?|up|upwards?|climb(s|ed|ing)?|jump(s|ed|ing)?|surg(es?|ed|ing)|soar(s|ed|ing)?|improv(es?|ed|ing)|gain(s|ed|ing)?|expand(s|ed|ing)?|higher|more|bigger|larger|greater)\b/,
  /\b(went|goes|go|going) from 1[, ]?200\b.*\b1[, ]?800\b/,
  /\b(reach(es|ed|ing)?|hit) 1[, ]?800\b(?! in (january|february|march))/,
  // Both figures, in order: "from 1,200 in January to 1,800 in April", "1,800 in April, compared with 1,200 in January".
  /\bfrom 1[, ]?200\b((?!\b(april|march|february)\b).)*\b(to|until) 1[, ]?800\b|\b(start|begin)\w* (at|with|from) 1[, ]?200\b.*\b(end|finish)\w* (at|with|on) 1[, ]?800\b/,
  /\b1[, ]?800\b(?! in (january|february|march))((?!\bjanuary\b).)*\b(compared (with|to)|against|versus|vs\.?|instead of|from) (only |just )?1[, ]?200\b(?! in (april|march|february))/,
  new RegExp(`${MOST}${NOT_BETWEEN}\\bapril\\b|\\bapril\\b${NOT_BETWEEN}${MOST}`),
]
const RANGE = [/\b1[, ]?200\b/, /\b1[, ]?800\b/, /\b1\.[28] ?(k|thousand)\b/, /\b50 ?(%|per ?cent\b)/, /\bby (a )?half\b/, /\b600\b/, /\b1\.5 ?(x|times)\b/, /\bone and a half times\b/]
const oneOf = (patterns: RegExp[]) => patterns.map((p) => p.source).join("|")

export const ALT_TEXT_RULES: Record<AltTextScenario, AltTextRules> = {
  entrance: {
    decorative: false, maxLength: 150,
    must: [
      { label: "Says what it shows (the entrance)", any: /\b(entrances?|entry|entryway|doors?|doorway|way in)\b/ },
      { label: "Mentions the ramp (step-free access)", any: /\b(ramps?|ramped|step[- ]?free|stepless|(no|without|avoids?) (any )?(steps?|stairs)|level (access|entry|entrance)|wheelchairs?|slop(e|es|ed|ing)|level threshold)\b/ },
      { label: "Mentions the automatic door", any: /\b(auto|automatic(ally)?|automated|sliding|slides?|powered|power|motori[sz]ed|sensors?|motion[- ]?activated|opens? (by (itself|themselves)|on (its|their) own)|self[- ]?opening|electric)\b/ },
    ],
    model: "Step-free entrance: a ramp leads up to an automatic sliding door",
  },
  decorative: { decorative: true, maxLength: 0, must: [], model: "Mark it decorative: empty alt (alt=\"\"), so screen readers skip it." },
  "icon-link": {
    decorative: false, maxLength: 40,
    must: [{ label: "Names the function (search)", any: /\bsearch\b/ }],
    avoid: [{ label: "Describes the picture instead of the function (magnifier, magnifying glass, icon)", re: /\b(magnif\w*|glass|icon)\b/ }],
    model: "Search",
  },
  chart: {
    decorative: false, maxLength: 160,
    must: [
      { label: "Says what is measured (appointments booked online)", any: /^(?=.*\b(appointments?|book(s|ed|ings?)?)\b)(?=.*\b(online|web|website|internet|digital)\b)/ },
      { label: "Gives the main finding (it rises), or says the figures are in the table", any: new RegExp(`^(?!.*(?:${oneOf(WRONG_FINDING)})).*(?:${oneOf([...FINDING, ...POINTS_TO_TABLE])})`) },
      { label: "Includes the range or change (1,200 to 1,800, or 50%), or says the figures are in the table", any: new RegExp(oneOf([...RANGE, ...POINTS_TO_TABLE])) },
    ],
    model: "Bar chart: appointments booked online rose every month, from 1,200 in January to 1,800 in April, a 50% increase. Full figures in the table below.",
  },
  logo: {
    decorative: false, maxLength: 40,
    must: [{ label: "Includes the clinic name (Fernhill)", any: /\bfernhill\b/ }],
    avoid: [
      { label: "Uses the word logo, which adds nothing for most users", re: /\blogo\b/ },
      { label: "Describes the picture instead of the destination (circle, leaf, colors, image)", re: /\b(circles?|leaf|leaves|teal|white|green|symbol|icon|images?|pictures?)\b/ },
    ],
    model: "Fernhill Clinic home",
  },
}

const REDUNDANT_START = { label: "Starts with “image of”, “picture of” or “photo of” (screen readers already say image)", re: /^((an?|the) )?(images?|pictures?|photos?|photographs?|graphics?) (of|showing|shows)\b/ }

export function checkAltText(rules: AltTextRules, answer: string, markedDecorative: boolean): Array<{ label: string; pass: boolean }> {
  const value = answer.trim()
  const lower = value.toLowerCase().replace(/\s+/g, " ")
  if (rules.decorative) return [{ label: "Marked as decorative", pass: markedDecorative }, { label: "No alt text written", pass: !value }]
  return [
    { label: "Not marked as decorative (it carries information)", pass: !markedDecorative },
    ...rules.must.map((m) => ({ label: m.label, pass: m.any.test(lower) })),
    ...[REDUNDANT_START, ...(rules.avoid ?? [])].map((a) => ({ label: `Avoids: ${a.label}`, pass: !a.re.test(lower) })),
    { label: `Concise (${value.length} of about ${rules.maxLength} characters)`, pass: value.length > 0 && value.length <= rules.maxLength },
  ]
}

/** Words that name no destination. A link made only of these says nothing on its own: "Download the PDF", "Read the full story". */
const FILLER = new Set(
  ("click tap press select go going to read see look at learn find out get view open visit download print continue reading next right over here there even more keep on how where why who what when all show some others " +
    "this that it the a an our your full whole complete link links page pages website site web story article post guide document file details detail " +
    "info information about now pdf doc docx xls xlsx csv kb mb gb " +
    "discover explore browse start started begin proceed check follow use try back previous tell me hyperlink url").split(" "),
)
/** Whole links that say nothing although their words could: "take" and "in" are not filler ("What to take", "Check in"). */
const EMPTY_PHRASE = /^(?:(?:take|have) a (?:quick )?look|take me there|let['’]?s go|jump in|dive in)(?: (?:here|now))?[\s.!…]*$/i
/** Made of filler, but it names a topic: "How to use this site", "How to get started". */
const TOPIC = /^how to (?:use|start|begin|get started)\b/i
const isVague = (text: string) => EMPTY_PHRASE.test(text) || (!TOPIC.test(text) && (text.toLowerCase().match(/\p{L}+/gu) ?? []).every((word) => FILLER.has(word)))
/** A web address, with or without https://, or a bare file name. */
const isAddress = (text: string) => /^(https?:\/\/|www\.)/i.test(text) || /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(text)

/** What is wrong with one link's text, given every link on the page. */
export function checkLinkText(text: string, all: string[], needsFormat: boolean): string[] {
  const t = text.trim()
  const problems: string[] = []
  if (!t) return ["The link has no text."]
  if (isVague(t)) problems.push("Vague: out of context, it does not say where it goes.")
  if (isAddress(t)) problems.push("A raw web address or file name is long to listen to and hard to understand.")
  if (/\bclick\b/i.test(t)) problems.push("“Click” assumes a mouse; describe the destination instead.")
  if (needsFormat && !/\bpdf\b/i.test(t)) problems.push("Say it is a PDF, so people know a file will download.")
  if (t.length > 90) problems.push("Long: keep link text short and front-load the key words.")
  if (all.filter((v) => v.trim().toLowerCase() === t.toLowerCase()).length > 1) problems.push("Another link has the same text but a different destination.")
  return problems
}
