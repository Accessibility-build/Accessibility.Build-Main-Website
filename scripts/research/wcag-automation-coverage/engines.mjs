// One extractor per engine. Each returns { rules, facts }.
//
// A rule record is the same shape for every engine:
//   id             the engine's own rule, audit, item or message id
//   criteria       WCAG success criteria the engine itself maps it to ("1.4.3")
//   outcome        "failure"  it can report a definite failure with nobody's help
//                  "review"   it can only raise something short of a failure: a needs-review
//                             result, a warning, a notice, an alert, a recommendation, an item
//                             to verify, or a question
//                  "none"     it exists but its metadata shows no way for it to report
//   engineOutcome  the engine's own words for that outcome
//   soft           set when the engine's own word for a review result is weaker than "needs
//                  review" (IBM's recommendations, HTML_CodeSniffer's notices, WAVE's features)
//   default        true when the engine's default run both runs the rule and reports it
//   defaultNote    why not, when default is false
//   deprecated     true when the engine marks it deprecated
//
// Engine-specific fields say where a classification comes from: `evidence` on Alfa rules that
// can ask a person a question, `adjusted` and `caveat` on this site's own rules.
//
// Nothing is typed in by hand: every value is read from the engine's package or
// source at the version pinned in sources.mjs. Where the metadata does not say
// something, the record says so instead of guessing.

import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { AUDITOR_ADJUSTMENTS, AUDITOR_CAVEATS, AUDITOR_STEP_BUDGETS } from "./auditor-notes.mjs"
import { REPO_ROOT, balanced, criterionFromAxeTag, isCriterion, splitTopLevel, stripComments, uniqueSorted, walk } from "./util.mjs"

const require = createRequire(import.meta.url)

/* ------------------------------------------------------------------ */
/* axe-core                                                            */
/* ------------------------------------------------------------------ */

const AXE_FLAG_TAGS = ["best-practice", "experimental", "deprecated", "review-item", "wcag2a-obsolete"]
const AXE_LEVEL_TAG = /^wcag2\d?a{1,3}$/

/**
 * Reads axe-core's rules through its public axe.getRules(), plus two things getRules() leaves
 * out and the package still carries: whether a rule ships disabled, and which result types its
 * checks can produce. The second is worked out exactly as axe-core's own build does it for the
 * "Issue Type" column of doc/rule-descriptions.md (build/configure.mjs: a rule can fail when it
 * is not reviewOnFail and one of its checks has a fail message; it can need review when one of
 * its checks has an incomplete message, or it is reviewOnFail).
 */
export function extractAxe(packageDir) {
  const axe = require(path.join(packageDir, "axe.js"))
  const audit = axe._audit
  const published = new Map(axe.getRules().map((rule) => [rule.ruleId, rule]))
  const excludedTags = audit.tagExclude ?? []

  const rules = audit.rules.map((rule) => {
    const listed = published.get(rule.id)
    if (!listed) throw new Error(`axe-core: ${rule.id} is not returned by getRules()`)
    const tags = listed.tags
    const checks = [...rule.any, ...rule.all, ...rule.none]
      .map((check) => audit.data.checks[typeof check === "string" ? check : check.id])
      .filter((meta) => meta && meta.impact)
    const canFail = !rule.reviewOnFail && checks.some((meta) => Boolean(meta.messages?.fail))
    const canReview = checks.some((meta) => Boolean(meta.messages?.incomplete) || rule.reviewOnFail)
    const experimental = tags.includes("experimental")
    const deprecated = tags.includes("deprecated")
    const isDefault = rule.enabled !== false && !tags.some((tag) => excludedTags.includes(tag))
    const record = {
      id: rule.id,
      criteria: uniqueSorted(tags.map(criterionFromAxeTag).filter(Boolean)),
      outcome: canFail ? "failure" : canReview ? "review" : "none",
      engineOutcome: [canFail ? "failure" : null, canReview ? "needs review" : null].filter(Boolean).join(", ") || "none stated",
      default: isDefault,
      tags: tags.filter((tag) => AXE_FLAG_TAGS.includes(tag) || AXE_LEVEL_TAG.test(tag)),
    }
    if (!isDefault) record.defaultNote = deprecated ? "deprecated" : experimental ? "experimental" : "shipped disabled"
    if (deprecated) record.deprecated = true
    if (rule.reviewOnFail) record.reviewOnFail = true
    return record
  })

  return { rules, facts: { version: axe.version, excludedTags, ruleCount: rules.length } }
}

/* ------------------------------------------------------------------ */
/* Lighthouse                                                          */
/* ------------------------------------------------------------------ */

/**
 * Lighthouse states no WCAG mapping of its own. Its accessibility audits are named after the
 * axe-core rules they report, so each audit takes the criteria of the axe rule with the same id,
 * from the axe-core version that Lighthouse release bundles.
 *
 * read(file) returns one file of the Lighthouse repository at the pinned commit.
 */
export async function extractLighthouse(read, axeRules, axeVersion) {
  const manifest = JSON.parse(await read("package.json"))
  const bundledAxe = manifest.dependencies["axe-core"]
  if (bundledAxe !== axeVersion) {
    throw new Error(`Lighthouse ${manifest.version} bundles axe-core ${bundledAxe}, but the axe-core table is ${axeVersion}. Pin axe-core to ${bundledAxe} in sources.mjs.`)
  }

  const config = stripComments(await read("core/config/default-config.js"))
  const categoryStart = config.indexOf("'accessibility': {")
  if (categoryStart === -1) throw new Error("Lighthouse: accessibility category not found in default-config.js")
  const category = balanced(config, config.indexOf("{", categoryStart), "{}").inner
  const refsStart = category.indexOf("auditRefs: [")
  const refs = balanced(category, category.indexOf("[", refsStart), "[]").inner
  const auditRefs = Array.from(refs.matchAll(/\{id: '([^']+)', weight: (\d+)(?:, group: '([^']+)')?\}/g)).map((match) => ({
    id: match[1],
    weight: Number(match[2]),
    group: match[3] ?? null,
  }))
  const entryCount = (refs.match(/\{id:/g) ?? []).length
  if (auditRefs.length === 0 || auditRefs.length !== entryCount) {
    throw new Error(`Lighthouse: read ${auditRefs.length} of ${entryCount} accessibility auditRefs`)
  }

  // Where each audit's source lives ("accessibility/manual/focus-traps").
  const auditFiles = new Map(Array.from(config.matchAll(/'accessibility\/((?:manual\/)?[a-z0-9-]+)'/g)).map((match) => [match[1].split("/").pop(), match[1]]))

  // How Lighthouse runs axe-core: the tags it runs by, and the rules it switches on or off by name.
  const gatherer = stripComments(await read("core/gather/gatherers/accessibility.js"))
  const runOnlyStart = gatherer.indexOf("let runOnly = {")
  const runOnlyBlock = balanced(gatherer, gatherer.indexOf("{", runOnlyStart), "{}").inner
  const runTags = Array.from(runOnlyBlock.matchAll(/'(wcag[a-z0-9]+|best-practice)'/g)).map((match) => match[1])
  const rulesStart = gatherer.indexOf("rules: {")
  const rulesBlock = balanced(gatherer, gatherer.indexOf("{", rulesStart), "{}").inner
  const switches = new Map(Array.from(rulesBlock.matchAll(/'([a-z0-9-]+)': \{enabled: (true|false)\}/g)).map((match) => [match[1], match[2] === "true"]))
  if (runTags.length === 0 || switches.size === 0) throw new Error("Lighthouse: could not read how the gatherer runs axe-core")

  // Lighthouse's own report skips the audits it puts in the group "hidden". They still run, and
  // their results are in the JSON output.
  const renderer = stripComments(await read("report/renderer/category-renderer.js"))
  if (!renderer.includes("if (auditRef.group === 'hidden') continue;")) {
    throw new Error("Lighthouse: the report renderer no longer skips the hidden group the way this script assumes")
  }

  const axeById = new Map(axeRules.map((rule) => [rule.id, rule]))
  const rules = []
  for (const ref of auditRefs) {
    const file = auditFiles.get(ref.id)
    if (!file) throw new Error(`Lighthouse: no audit file listed for ${ref.id}`)
    const source = stripComments(await read(`core/audits/accessibility/${file}.js`))
    if (!source.includes(`id: '${ref.id}'`)) throw new Error(`Lighthouse: ${file}.js does not declare id ${ref.id}`)
    const manual = /extends ManualAudit/.test(source)
    const informative = /scoreDisplayMode: AxeAudit\.SCORING_MODES\.INFORMATIVE/.test(source)

    if (manual) {
      rules.push({
        id: ref.id,
        criteria: [],
        outcome: "review",
        engineOutcome: "manual check (a prompt for the reader, no test runs)",
        default: true,
        mode: "manual",
        weight: ref.weight,
      })
      continue
    }
    if (!/extends AxeAudit/.test(source)) throw new Error(`Lighthouse: ${ref.id} is neither a manual audit nor an axe audit`)
    const axeRule = axeById.get(ref.id)
    if (!axeRule) throw new Error(`Lighthouse: audit ${ref.id} has no axe-core ${axeVersion} rule of the same name`)

    const axeTags = axeRule.tags
    const runsByTag = runTags.some((tag) => axeTags.includes(tag)) && !axeTags.includes("experimental") && !axeTags.includes("deprecated")
    const runs = switches.has(ref.id) ? switches.get(ref.id) : runsByTag
    const hidden = ref.group === "hidden"
    const mode = informative ? "informative" : "binary"
    // A binary audit fails only on an axe violation. An informative audit lists violations and
    // needs-review results without a pass or fail (core/audits/accessibility/axe-audit.js).
    const outcome = informative ? (axeRule.outcome === "none" ? "none" : "review") : axeRule.outcome === "failure" ? "failure" : "none"
    const record = {
      id: ref.id,
      criteria: axeRule.criteria,
      outcome,
      engineOutcome: informative ? "informative (listed, no pass or fail)" : "binary (pass or fail)",
      default: runs && !hidden,
      mode,
      weight: ref.weight,
      group: ref.group,
      axeOutcome: axeRule.engineOutcome,
    }
    if (hidden) record.hidden = true
    if (!record.default) record.defaultNote = !runs ? "the axe-core rule is switched off" : "runs, but is left out of the report"
    rules.push(record)
  }

  return {
    rules,
    facts: {
      version: manifest.version,
      bundledAxe,
      runTags,
      // axe rules Lighthouse runs that have no audit of their own are not reported by it.
      switchedOff: Array.from(switches).filter(([, on]) => !on).map(([id]) => id).sort(),
    },
  }
}

/* ------------------------------------------------------------------ */
/* WAVE                                                                */
/* ------------------------------------------------------------------ */

const WAVE_OUTCOME = { error: "failure", contrast: "failure", alert: "review", feature: "review", structure: "review", aria: "review" }
const WAVE_LABEL = { error: "error", contrast: "contrast error", alert: "alert", feature: "feature", structure: "structural element", aria: "ARIA item" }
// Alerts are WAVE's own flag for a likely problem. The other three types show what is on the page
// for a person to verify, so a cell that rests on them alone is marked.
const WAVE_SOFT = { feature: "items to verify", structure: "items to verify", aria: "items to verify" }

/**
 * WebAIM's item documentation. Only the item id, its type and the criteria it is mapped to are
 * kept; WebAIM's titles and descriptions are not copied.
 *
 * WAVE's help says errors "need to be fixed", features "should be verified", and the other icons
 * mark things "you should look at". So errors and contrast errors are failures and every other
 * type is something for a person to review. extract.mjs checks those words are still on the page.
 */
export function extractWave(items) {
  if (!Array.isArray(items) || items.length === 0) throw new Error("WAVE: the documentation endpoint returned no items")
  const rules = items.map((item) => {
    if (!(item.type in WAVE_OUTCOME)) throw new Error(`WAVE: unknown item type "${item.type}" on ${item.name}`)
    const criteria = (item.guidelines ?? []).map((guideline) => {
      const match = String(guideline.name).match(/^(\d\.\d\.\d{1,2})\s/)
      if (!match) throw new Error(`WAVE: cannot read a criterion from "${guideline.name}" on ${item.name}`)
      return match[1]
    })
    return {
      id: item.name,
      criteria: uniqueSorted(criteria),
      outcome: WAVE_OUTCOME[item.type],
      engineOutcome: WAVE_LABEL[item.type],
      default: true,
      type: item.type,
      ...(WAVE_SOFT[item.type] ? { soft: WAVE_SOFT[item.type] } : {}),
    }
  })
  const byType = {}
  for (const rule of rules) byType[rule.type] = (byType[rule.type] ?? 0) + 1
  return { rules, facts: { itemCount: rules.length, byType } }
}

/* ------------------------------------------------------------------ */
/* IBM Equal Access                                                    */
/* ------------------------------------------------------------------ */

// IBM's own table (accessibility-checker-engine/src/genHelp.ts, valueMap).
const IBM_CLASS = {
  VIOLATION: { Fail: "Violation", Potential: "Needs review", Manual: "Needs review" },
  RECOMMENDATION: { Fail: "Recommendation", Potential: "Recommendation", Manual: "Recommendation" },
}

/**
 * Reads the rule objects of accessibility-checker-engine. Each rule lists rule sets, and for each
 * the requirement numbers and a level (VIOLATION or RECOMMENDATION). What kind of result a reason
 * code is (Fail, Potential, Manual, Pass) is not a field; IBM's documentation generator reads it
 * from the rule's code (genHelp.ts), and this function uses the same expression. verify.mjs checks
 * the result against the help/rules.csv file IBM ships in the package.
 */
export function extractIbm(packageDir, policy, defaultPolicy) {
  const ace = require(path.join(packageDir, "ace-node.js"))
  const checker = new ace.Checker()
  const allRules = Object.values(checker.engine.ruleMap)

  const reasonType = (rule, code) => {
    const match = new RegExp(`\\.Rule([^()) ]+)[ ()]+["']${code}["']`).exec(rule.run.toString())
    return match ? match[1] : null
  }
  const entryFor = (rule, id) => rule.rulesets.filter((entry) => [].concat(entry.id).includes(id))
  const classesOf = (rule, entry) => {
    const codes = entry.reasonCodes ?? Object.keys(rule.messages["en-US"]).filter((code) => code !== "group")
    const classes = new Set()
    for (const code of codes) {
      const type = reasonType(rule, code)
      if (!type) {
        // "0" is the rule's own title, not a reason. Anything else is a reason we could not classify.
        if (code !== "0") throw new Error(`IBM: cannot tell what kind of result ${rule.id}:${code} is`)
        continue
      }
      if (type === "Pass") continue
      const label = IBM_CLASS[entry.level]?.[type]
      if (!label) throw new Error(`IBM: no class for level ${entry.level} and result ${type} (${rule.id})`)
      classes.add(label)
    }
    return ["Violation", "Needs review", "Recommendation"].filter((label) => classes.has(label))
  }
  const outcomeOf = (classes) => (classes.includes("Violation") ? "failure" : classes.length > 0 ? "review" : "none")

  const rules = []
  let outsidePolicy = 0
  for (const rule of allRules.sort((a, b) => a.id.localeCompare(b.id))) {
    const entries = entryFor(rule, policy)
    if (entries.length === 0) {
      outsidePolicy += 1
      continue
    }
    for (const entry of entries) {
      const numbers = [].concat(entry.num)
      const classes = classesOf(rule, entry)
      const record = {
        id: rule.id,
        criteria: uniqueSorted(numbers.filter(isCriterion)),
        outcome: outcomeOf(classes),
        engineOutcome: classes.join(", ") || "pass only",
        default: true,
        level: entry.level,
      }
      // IBM defines a recommendation as an opportunity to apply a best practice, not as a doubt.
      if (classes.length === 1 && classes[0] === "Recommendation") record.soft = "recommendations"
      const other = numbers.filter((number) => !isCriterion(number))
      if (other.length > 0) record.otherRequirements = other
      if (entry.reasonCodes) record.reasonCodes = entry.reasonCodes
      // The same rule under the rule set the checker runs unless told otherwise.
      const sameNumbers = entryFor(rule, defaultPolicy).find((candidate) => [].concat(candidate.num).join() === numbers.join() && String(candidate.reasonCodes) === String(entry.reasonCodes))
      if (sameNumbers) {
        const defaultClasses = classesOf(rule, sameNumbers)
        if (defaultClasses.join() !== classes.join()) record.defaultPolicyOutcome = defaultClasses.join(", ")
      }
      rules.push(record)
    }
  }

  return {
    rules,
    facts: {
      ruleCount: new Set(rules.map((rule) => rule.id)).size,
      engineRuleCount: allRules.length,
      outsidePolicy,
      policies: checker.getGuidelines().filter((guideline) => guideline.type !== "extension").map((guideline) => ({ id: guideline.id, name: guideline.name })),
    },
  }
}

/* ------------------------------------------------------------------ */
/* HTML_CodeSniffer                                                    */
/* ------------------------------------------------------------------ */

const HTMLCS_OUTCOME = { ERROR: "failure", WARNING: "review", NOTICE: "review" }

/**
 * HTML_CodeSniffer has one sniff file per success criterion, and each message a sniff can add
 * carries a level: ERROR, WARNING or NOTICE. This reads every HTMLCS.addMessage call in the
 * WCAG sniffs. Three calls take the level from a variable; those are resolved from the
 * assignments in the same function, or from the callers when the variable is a parameter.
 */
export function extractHtmlcs(packageDir, defaultStandard) {
  const standardsDir = path.join(packageDir, "Standards")
  const sniffRoot = path.join(standardsDir, "WCAG2AAA", "Sniffs")
  const files = walk(sniffRoot).filter((file) => file.endsWith(".js"))
  const sniffName = (file) => path.basename(file, ".js")
  const sources = new Map(files.map((file) => [sniffName(file), stripComments(fs.readFileSync(file, "utf8"))]))

  // Which standards include which sniffs.
  const standards = {}
  for (const standard of ["WCAG2A", "WCAG2AA", "WCAG2AAA"]) {
    const ruleset = stripComments(fs.readFileSync(path.join(standardsDir, standard, "ruleset.js"), "utf8"))
    standards[standard] = new Set(Array.from(ruleset.matchAll(/'Principle\d\.Guideline\d_\d\.([\w]+)'/g)).map((match) => match[1]))
    if (standards[standard].size === 0) throw new Error(`HTML_CodeSniffer: no sniffs read from the ${standard} ruleset`)
  }

  const messages = []
  for (const [sniff, source] of sources) {
    let index = 0
    while ((index = source.indexOf("HTMLCS.addMessage(", index)) !== -1) {
      const open = index + "HTMLCS.addMessage".length
      const { inner, end } = balanced(source, open)
      const args = splitTopLevel(inner)
      const levelArg = args[0]
      const codeArg = args[3]
      const translation = inner.match(/getTranslation\(\s*["']([^"']+)["']\s*\)/)?.[1] ?? null
      let code
      let codeFrom
      if (codeArg && /^(['"])[^'"]*\1$/.test(codeArg)) {
        code = codeArg.slice(1, -1)
        codeFrom = "code"
      } else if (codeArg && /^(['"])[^'"]*\1\s*\+/.test(codeArg)) {
        code = `${codeArg.match(/^(['"])([^'"]*)\1/)[2]}*`
        codeFrom = "code prefix"
      } else if (translation) {
        code = translation.replace(new RegExp(`^${sniff.match(/^\d+_\d+_\d+/)[0]}_`), "")
        codeFrom = "message key"
      } else {
        // A variable: list the string values the same function gives it.
        const start = Array.from(source.slice(0, index).matchAll(/\w+: function\([^)]*\)/g)).pop()?.index ?? 0
        const values = /^\w+$/.test(codeArg ?? "")
          ? Array.from(new Set(Array.from(source.slice(start, index).matchAll(new RegExp(`\\b${codeArg}\\s*=\\s*'([^']+)'`, "g"))).map((match) => match[1])))
          : []
        code = values.length > 0 ? values.join(" or ") : "(set in code)"
        codeFrom = values.length > 0 ? "code variable" : "none"
      }

      const levels = []
      const literal = levelArg.match(/^HTMLCS\.(ERROR|WARNING|NOTICE)$/)
      if (literal) {
        levels.push({ sniff, level: literal[1] })
      } else {
        // The function this call sits in, to see whether the variable is one of its parameters.
        const before = source.slice(0, index)
        const definitions = Array.from(before.matchAll(/(\w+): function\(([^)]*)\)/g))
        const enclosing = definitions[definitions.length - 1]
        const params = enclosing ? enclosing[2].split(",").map((param) => param.trim()) : []
        const paramIndex = params.indexOf(levelArg)
        if (paramIndex !== -1) {
          // A parameter: each caller decides the level, and the message belongs to the caller's sniff.
          for (const [caller, callerSource] of sources) {
            for (const call of callerSource.matchAll(new RegExp(`\\.${enclosing[1]}\\(`, "g"))) {
              const callArgs = splitTopLevel(balanced(callerSource, call.index + call[0].length - 1).inner)
              const passed = callArgs[paramIndex]?.match(/^HTMLCS\.(ERROR|WARNING|NOTICE)$/)
              if (passed) levels.push({ sniff: caller, level: passed[1] })
            }
          }
        } else {
          const functionBody = enclosing ? source.slice(enclosing.index, index) : before
          for (const assignment of functionBody.matchAll(new RegExp(`\\b${levelArg}\\s*=\\s*HTMLCS\\.(ERROR|WARNING|NOTICE)`, "g"))) {
            levels.push({ sniff, level: assignment[1] })
          }
        }
        if (levels.length === 0) throw new Error(`HTML_CodeSniffer: cannot resolve the level "${levelArg}" in ${sniff}.js`)
      }
      for (const entry of levels) messages.push({ ...entry, code, codeFrom })
      index = end
    }
  }

  // One record per sniff, message code and level.
  const seen = new Map()
  for (const message of messages) {
    const key = `${message.sniff}|${message.code}|${message.level}`
    if (!seen.has(key)) seen.set(key, message)
  }
  const rules = Array.from(seen.values())
    .map((message) => {
      const criterion = message.sniff.match(/^(\d+)_(\d+)_(\d+)/).slice(1).join(".")
      const inStandards = Object.keys(standards).filter((standard) => standards[standard].has(message.sniff))
      const isDefault = inStandards.includes(defaultStandard)
      const record = {
        id: `${message.sniff}.${message.code}`,
        criteria: [criterion],
        outcome: HTMLCS_OUTCOME[message.level],
        engineOutcome: message.level.toLowerCase(),
        default: isDefault,
        standards: inStandards,
        sniff: message.sniff,
      }
      if (message.level === "NOTICE") record.soft = "notices"
      if (!isDefault) record.defaultNote = inStandards.length > 0 ? `${inStandards.join(" and ")} standard only` : "in no WCAG standard"
      if (message.codeFrom !== "code") record.idFrom = message.codeFrom
      return record
    })
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))

  const byLevel = {}
  for (const message of seen.values()) byLevel[message.level] = (byLevel[message.level] ?? 0) + 1
  const sniffsWithoutMessages = Array.from(sources.keys()).filter((sniff) => !messages.some((message) => message.sniff === sniff))

  // What HTML_CodeSniffer's own auditor shows on a first run: which message levels are switched on.
  const auditor = stripComments(fs.readFileSync(path.join(packageDir, "Auditor", "HTMLCSAuditor.js"), "utf8"))
  const shown = auditor.match(/_options\.show = \{\s*error: (true|false),\s*warning: (true|false),\s*notice: (true|false)\s*\};/)
  if (!shown) throw new Error("HTML_CodeSniffer: could not read which message levels its auditor shows by default")

  return {
    rules,
    facts: {
      sniffFiles: files.length,
      messageCount: rules.length,
      byLevel,
      sniffsWithoutMessages,
      standards: Object.fromEntries(Object.entries(standards).map(([standard, set]) => [standard, set.size])),
      auditorShowsAtFirst: { error: shown[1] === "true", warning: shown[2] === "true", notice: shown[3] === "true" },
    },
  }
}

/**
 * Pa11y's defaults, from its source at the pinned commit: the package its HTML_CodeSniffer runner
 * loads, its default runner and standard, and whether warnings and notices are in its results.
 * read(file) returns one file of the Pa11y repository.
 */
export async function readPa11yDefaults(read) {
  const manifest = JSON.parse(await read("package.json"))
  const runner = await read("lib/runners/htmlcs.js")
  const loads = runner.match(/require\.resolve\('([^']+)\/build\/HTMLCS\.js'\)/)?.[1]
  const main = await read("lib/pa11y.js")
  const flag = (name) => main.match(new RegExp(`\\b${name}: (true|false),`))?.[1]
  const standard = main.match(/\bstandard: '([A-Z0-9]+)',/)?.[1]
  const runners = main.match(/\brunners: \[\s*'([a-z]+)'\s*\],/)?.[1]
  if (!loads || !standard || !runners || !flag("includeNotices") || !flag("includeWarnings")) {
    throw new Error("Pa11y: could not read its defaults from lib/pa11y.js and lib/runners/htmlcs.js")
  }
  return {
    version: manifest.version,
    loads,
    requires: manifest.dependencies[loads] ?? null,
    defaultRunner: runners,
    defaultStandard: standard,
    includesWarnings: flag("includeWarnings") === "true",
    includesNotices: flag("includeNotices") === "true",
  }
}

/* ------------------------------------------------------------------ */
/* Siteimprove Alfa                                                    */
/* ------------------------------------------------------------------ */

const ALFA_OUTCOMES = ["failed", "passed", "cantTell", "inapplicable"]

/** How one Alfa rule fared in W3C's implementation report, counted over distinct test cases. */
function alfaImplementationResults(implementation) {
  const byProcedure = new Map()
  for (const mapping of implementation.actRuleMapping ?? []) {
    const seen = new Set()
    for (const testCase of mapping.testCaseResults ?? []) {
      if (seen.has(testCase.testcaseId)) continue
      seen.add(testCase.testcaseId)
      for (const result of testCase.procedureResults ?? []) {
        const key = result.procedureName.toLowerCase()
        if (!byProcedure.has(key)) byProcedure.set(key, { actRules: [], testCases: 0, expectedToFail: 0, failedWhereExpected: 0, cantTellWhereExpected: 0, failedAnywhere: 0, cantTellAnywhere: 0 })
        const tally = byProcedure.get(key)
        if (!tally.actRules.includes(mapping.ruleId)) tally.actRules.push(mapping.ruleId)
        tally.testCases += 1
        const failed = result.outcomes.includes("failed")
        const cantTell = result.outcomes.includes("cantTell")
        if (failed) tally.failedAnywhere += 1
        if (cantTell) tally.cantTellAnywhere += 1
        if (testCase.expected === "failed") {
          tally.expectedToFail += 1
          if (failed) tally.failedWhereExpected += 1
          if (cantTell) tally.cantTellWhereExpected += 1
        }
      }
    }
  }
  return byProcedure
}

/**
 * What a rule's own tests expect. Each test in Alfa's rule.spec.tsx evaluates the rule on a small
 * document, with or without an oracle (the stand-in for a person answering), and states the
 * outcomes it must give. A test counts as "with an oracle" when it mentions one at all.
 */
function alfaTestExpectations(spec) {
  const starts = Array.from(spec.matchAll(/^test\(/gm)).map((match) => match.index)
  const tally = { tests: starts.length, noOracle: {}, withOracle: {} }
  for (const outcome of ALFA_OUTCOMES) {
    tally.noOracle[outcome] = 0
    tally.withOracle[outcome] = 0
  }
  starts.forEach((start, index) => {
    const block = spec.slice(start, starts[index + 1] ?? spec.length)
    const side = /\boracle\(/.test(block) ? tally.withOracle : tally.noOracle
    for (const outcome of ALFA_OUTCOMES) if (new RegExp(`\\b${outcome}\\(`).test(block)) side[outcome] += 1
  })
  return tally
}

/**
 * Alfa's compiled rules declare a URI, a list of requirements and tags, and their type
 * declarations say whether a rule can put a question to a person (the third type argument is
 * `Question.Metadata`) or never does (`{}`). A rule that never asks always decides on its own.
 *
 * A rule that can ask is classified one at a time, by what it does when nobody answers:
 *   fails    it still reports a failure when it can decide (the contrast rules work this way)
 *   asks     it reports "cannot tell", which is something for a person to review
 *   silent   it reports nothing, because the question it needs answered comes first
 * The authority is W3C's implementation report for "Alfa (fully automated)", where it covers the
 * rule; otherwise the expectations in the rule's own tests at the pinned tag. Both are stored on
 * the record as `evidence`.
 *
 * options.implementation  the parsed implementation report
 * options.readTest(dir)   the text of packages/alfa-rules/test/<dir>/rule.spec.tsx, or null
 */
export async function extractAlfa(packageDir, { implementation, readTest }) {
  const dist = path.join(packageDir, "dist")
  const setOf = (file) => new Set(Array.from(stripComments(fs.readFileSync(path.join(dist, file), "utf8")).matchAll(/from "\.\/(sia-[a-z]*\d+)\/rule\.js"/g)).map((match) => match[1]))
  const stable = setOf("rules.js")
  const experimental = setOf("experimental.js")
  const deprecated = setOf("deprecated.js")
  if (stable.size === 0) throw new Error("Alfa: no rules read from dist/rules.js")
  const reported = alfaImplementationResults(implementation)

  const rules = []
  const conflicts = []
  for (const dir of fs.readdirSync(dist).filter((name) => /^sia-[a-z]*\d+$/.test(name))) {
    const source = stripComments(fs.readFileSync(path.join(dist, dir, "rule.js"), "utf8"))
    const types = stripComments(fs.readFileSync(path.join(dist, dir, "rule.d.ts"), "utf8"))
    const uri = source.match(/uri: "(https:\/\/alfa\.siteimprove\.com\/rules\/(sia-[a-z]*\d+))"/)
    // Deprecated and experimental variants live in sia-dr* and sia-er* folders and keep the URI of the rule they vary.
    if (!uri || uri[2] !== dir.replace(/^sia-[de]r/, "sia-r")) throw new Error(`Alfa: ${dir}/rule.js does not declare the URI its folder name implies`)

    const requirementsAt = source.indexOf("requirements: [")
    const requirements = requirementsAt === -1 ? "" : balanced(source, source.indexOf("[", requirementsAt), "[]").inner
    const declared = Array.from(requirements.matchAll(/(\w+)\.of\("([^"]+)"\)/g)).map((match) => ({ kind: match[1], value: match[2] }))

    // Two rules (the target size pair) declare no tags at all; the export they ship in still places them.
    const tagsAt = source.indexOf("tags: [")
    const tags = tagsAt === -1 ? "" : balanced(source, source.indexOf("[", tagsAt), "[]").inner
    const stability = tags.match(/Stability\.(\w+)/)?.[1] ?? null

    const declaration = types.match(/declare const _default: Rule\.(Atomic|Composite)</)
    if (!declaration) throw new Error(`Alfa: ${dir}/rule.d.ts has no rule type`)
    const typeArgs = splitTopLevel(balanced(types, declaration.index + declaration[0].length - 1, "<>").inner, { angle: true })
    const question = typeArgs[2]
    const asks = question !== "{}"
    if (asks && !/Question\.Metadata/.test(question)) throw new Error(`Alfa: unexpected question type "${question}" on ${dir}`)

    const set = stable.has(dir) ? "stable" : experimental.has(dir) ? "experimental" : deprecated.has(dir) ? "deprecated" : null
    if (!set) throw new Error(`Alfa: ${dir} is in none of rules.js, experimental.js or deprecated.js`)

    const record = {
      id: dir.toUpperCase(),
      criteria: uniqueSorted(declared.filter((entry) => entry.kind === "Criterion").map((entry) => entry.value)),
      outcome: "failure",
      engineOutcome: "decides on its own",
      default: set === "stable",
      kind: declaration[1].toLowerCase(),
      uri: uri[1],
    }
    if (set !== "stable") record.defaultNote = set

    if (asks) {
      // W3C's report names procedures by the stable folder name, so a variant never takes its rule's results.
      const w3c = reported.get(dir) ?? null
      const spec = await readTest(dir)
      const tests = spec ? alfaTestExpectations(spec) : null
      const fromW3c = w3c ? (w3c.failedWhereExpected > 0 ? "fails" : w3c.cantTellAnywhere > 0 ? "asks" : "silent") : null
      const fromTests = tests ? (tests.noOracle.failed > 0 ? "fails" : tests.noOracle.cantTell > 0 ? "asks" : tests.noOracle.passed + tests.noOracle.inapplicable > 0 ? "silent" : null) : null
      const unaided = fromW3c ?? fromTests ?? "unknown"
      if (fromW3c && fromTests && (fromW3c === "fails") !== (fromTests === "fails")) conflicts.push(record.id)

      record.outcome = unaided === "fails" ? "failure" : "review"
      record.engineOutcome =
        unaided === "fails"
          ? "can ask a person, and fails on its own when it can decide"
          : unaided === "asks"
            ? "asks a person, and reports that it cannot tell until answered"
            : unaided === "silent"
              ? "asks a person, and reports nothing until answered"
              : "asks a person"
      record.asks = true
      record.unaided = unaided
      record.evidence = {
        decidedBy: fromW3c ? "W3C implementation report" : fromTests ? "the rule's own tests" : "nothing found",
        ...(w3c ? { w3c: { alfaVersion: implementation.version, ...w3c } } : {}),
        ...(tests ? { tests } : {}),
      }
      // A review rule only counts as part of the default run when there is a record of it raising something unanswered.
      if (set === "stable" && unaided !== "fails" && unaided !== "asks") {
        record.default = false
        record.defaultNote = unaided === "silent" ? "silent until answered" : "unanswered case untested"
      }
    }

    if (set === "deprecated" || stability === "Deprecated") record.deprecated = true
    // The export a rule ships in decides; a tag that says otherwise is kept so it can be seen.
    if (stability && stability.toLowerCase() !== set) record.stabilityTag = stability.toLowerCase()
    const other = Array.from(new Set(declared.filter((entry) => entry.kind !== "Criterion").map((entry) => entry.kind))).sort()
    if (other.length > 0) record.otherRequirements = other
    rules.push(record)
  }
  rules.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))
  if (conflicts.length > 0) throw new Error(`Alfa: W3C's report and the rule's own tests disagree on whether these rules fail unanswered: ${conflicts.join(", ")}`)

  const asking = rules.filter((rule) => rule.asks)
  const count = (unaided) => asking.filter((rule) => rule.unaided === unaided).length
  return {
    rules,
    facts: {
      ruleCount: rules.length,
      stable: stable.size,
      experimental: experimental.size,
      deprecated: deprecated.size,
      canAsk: asking.length,
      canAskAndFailUnanswered: count("fails"),
      canAskAndReportCannotTell: count("asks"),
      canAskAndStaySilent: count("silent"),
      canAskUnknown: count("unknown"),
      decidedByW3c: asking.filter((rule) => rule.evidence.w3c).length,
      decidedByTests: asking.filter((rule) => !rule.evidence.w3c && rule.evidence.tests).length,
      w3cReport: { name: implementation.name, alfaVersion: implementation.version, lastModified: implementation.lastModified },
      tagDiffersFromExport: rules.filter((rule) => rule.stabilityTag).map((rule) => rule.id),
    },
  }
}

/* ------------------------------------------------------------------ */
/* This site's URL Accessibility Auditor                               */
/* ------------------------------------------------------------------ */

/**
 * Reads the auditor's own code: the tags and extra rules it runs axe-core with
 * (lib/url-audit/run.ts and report.ts), and its "ab-" rules (lib/url-audit/rules.ts, with the
 * scan step from checkForRule in compare.ts). Nothing is mapped that the code does not map.
 *
 * Then it applies auditor-notes.mjs, which reads our own tool more strictly than its code labels
 * it: a rule the code calls a violation is counted as review for a criterion when the check's own
 * message, or WCAG, says the finding can still pass. Every code line those notes rest on is
 * looked for again here, so a change to the auditor stops the script.
 *
 * Needs Node 22.18 or later, which can import the two TypeScript files directly.
 */
export async function extractOwnAuditor(installedAxeRules) {
  const read = (file) => fs.readFileSync(path.join(REPO_ROOT, file), "utf8")
  const list = (source, name, file) => {
    const match = source.match(new RegExp(`export const ${name} = \\[([^\\]]+)\\]`))
    if (!match) throw new Error(`URL auditor: ${name} not found in ${file}`)
    return Array.from(match[1].matchAll(/"([^"]+)"/g)).map((entry) => entry[1])
  }
  const runSource = read("lib/url-audit/run.ts")
  const axeTags = list(runSource, "AXE_TAGS", "lib/url-audit/run.ts")
  const reportSource = read("lib/url-audit/report.ts")
  const experimentalOn = list(reportSource, "EXPERIMENTAL_AXE_RULES", "lib/url-audit/report.ts")
  // report.ts turns a failure of a rule axe tags experimental into a review item.
  if (!/outcome: experimental \? "review" : outcome/.test(reportSource)) {
    throw new Error("URL auditor: report.ts no longer downgrades experimental axe rules the way this script assumes")
  }

  // The evidence in auditor-notes.mjs that is a line of this repository must still be there.
  const checkedEvidence = (owner, evidence) =>
    evidence.map((item) => {
      if (item.kind !== "code") return { kind: item.kind, url: item.url, quote: item.quote, checked: item.checked }
      const source = read(item.file)
      if (!source.includes(item.quote)) throw new Error(`URL auditor: ${item.file} no longer contains the line that ${owner} rests on. Read auditor-notes.mjs again.`)
      return { kind: "code", file: item.file, quote: item.quote }
    })

  const rules = []
  for (const rule of installedAxeRules) {
    const experimental = rule.tags.includes("experimental")
    const runsByTag = axeTags.some((tag) => rule.tags.includes(tag)) && !experimental && !rule.tags.includes("deprecated")
    if (!(experimentalOn.includes(rule.id) || runsByTag)) continue
    const outcome = rule.outcome === "failure" && !experimental ? "failure" : rule.outcome === "none" ? "none" : "review"
    rules.push({
      id: rule.id,
      criteria: rule.criteria,
      outcome,
      engineOutcome: outcome === "failure" ? "violation" : outcome === "review" ? (experimental ? "review (axe marks the rule experimental)" : "review") : "none stated",
      default: true,
      source: "axe-core",
      step: "axe",
    })
  }

  const { CUSTOM_RULES } = await import(pathToFileURL(path.join(REPO_ROOT, "lib/url-audit/rules.ts")).href)
  const { checkForRule } = await import(pathToFileURL(path.join(REPO_ROOT, "lib/url-audit/compare.ts")).href)
  const unmapped = []
  const adjusted = []
  for (const [id, rule] of Object.entries(CUSTOM_RULES)) {
    if (!["violation", "review"].includes(rule.outcome)) throw new Error(`URL auditor: unknown outcome ${rule.outcome} on ${id}`)
    if (rule.wcag.length === 0) unmapped.push(id)
    const base = {
      id,
      criteria: uniqueSorted(rule.wcag),
      outcome: rule.outcome === "violation" ? "failure" : "review",
      engineOutcome: rule.outcome,
      default: true,
      source: "accessibility.build",
      step: checkForRule(id),
    }
    const caveat = AUDITOR_CAVEATS.find((entry) => entry.rule === id)
    if (caveat) {
      let text = caveat.text
      for (const item of caveat.evidence) {
        if (!item.pattern) continue
        const captured = read(item.file).match(new RegExp(item.pattern))?.[1]
        if (!captured) throw new Error(`URL auditor: could not read the number in ${item.file} that the note on ${id} quotes`)
        text = text.replace("{n}", captured)
      }
      base.caveat = text
      base.caveatEvidence = checkedEvidence(id, caveat.evidence)
    }

    // A rule moved to review for some of its criteria becomes two records, one for each reading.
    const adjustment = AUDITOR_ADJUSTMENTS.find((entry) => entry.rule === id)
    if (adjustment && base.outcome === "failure") {
      const moved = base.criteria.filter((criterion) => adjustment.criteria.includes(criterion))
      const kept = base.criteria.filter((criterion) => !adjustment.criteria.includes(criterion))
      if (moved.length !== adjustment.criteria.length) throw new Error(`URL auditor: ${id} is no longer mapped to ${adjustment.criteria.join(", ")}. Read auditor-notes.mjs again.`)
      if (kept.length > 0) rules.push({ ...base, criteria: kept })
      rules.push({
        ...base,
        criteria: moved,
        outcome: adjustment.to,
        engineOutcome: `${rule.outcome} in the code, counted here as ${adjustment.to}`,
        adjusted: { from: base.outcome, to: adjustment.to, reason: adjustment.reason, evidence: checkedEvidence(id, adjustment.evidence) },
      })
      adjusted.push({ rule: id, criteria: moved })
      continue
    }
    if (adjustment) throw new Error(`URL auditor: ${id} is already ${rule.outcome} in the code. Remove its entry from auditor-notes.mjs.`)
    rules.push(base)
  }
  for (const entry of [...AUDITOR_ADJUSTMENTS, ...AUDITOR_CAVEATS]) {
    if (!(entry.rule in CUSTOM_RULES)) throw new Error(`URL auditor: auditor-notes.mjs names ${entry.rule}, which the auditor no longer has`)
  }

  // How much of the time budget each optional step needs to have left, in seconds.
  const stepNeedsSeconds = {}
  for (const budget of AUDITOR_STEP_BUDGETS) {
    const captured = runSource.match(new RegExp(budget.pattern))?.[1]
    if (!captured) throw new Error(`URL auditor: could not read the time the ${budget.label} step needs from lib/url-audit/run.ts`)
    stepNeedsSeconds[budget.step] = Number(captured.replace(/_/g, "")) / 1000
  }

  return {
    rules,
    facts: {
      axeTags,
      experimentalOn,
      axeRules: new Set(rules.filter((rule) => rule.source === "axe-core").map((rule) => rule.id)).size,
      ownRules: Object.keys(CUSTOM_RULES).length,
      unmapped,
      adjusted,
      stepNeedsSeconds,
    },
  }
}

/* ------------------------------------------------------------------ */
/* W3C ACT Rules (context, not an engine)                              */
/* ------------------------------------------------------------------ */

/**
 * The rules W3C publishes at w3.org/WAI/standards-guidelines/act/rules/, from the JSON that
 * site is built from. A rule is approved when it is neither proposed nor deprecated. A criterion
 * listed as "secondary" is kept apart: the rule relates to it but does not test it.
 */
export function extractAct(mapping) {
  const list = mapping["act-rules"]
  if (!Array.isArray(list) || list.length === 0) throw new Error("ACT: wcag-mapping.json holds no rules")
  const rules = list
    .map((rule) => {
      const requirements = rule.frontmatter?.accessibility_requirements ?? {}
      const criteria = []
      const secondary = []
      for (const [key, value] of Object.entries(requirements)) {
        const match = key.match(/^wcag2\d:(\d\.\d\.\d{1,2})$/)
        if (!match) continue
        if (value && typeof value === "object" && "secondary" in value) secondary.push(match[1])
        else criteria.push(match[1])
      }
      return {
        id: rule.frontmatter.id,
        status: rule.deprecated ? "deprecated" : rule.proposed ? "proposed" : "approved",
        type: rule.frontmatter.rule_type,
        url: `https://www.w3.org/WAI${rule.permalink}`,
        criteria: uniqueSorted(criteria),
        secondaryCriteria: uniqueSorted(secondary),
      }
    })
    .sort((a, b) => a.id.localeCompare(b.id))
  const count = (status) => rules.filter((rule) => rule.status === status).length
  return { rules, facts: { ruleCount: rules.length, approved: count("approved"), proposed: count("proposed"), deprecated: count("deprecated") } }
}
