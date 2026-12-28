#!/usr/bin/env node
// Compares lib/data/wcag-automation-coverage.json with what each vendor publishes
// for people to read, and with the engines' own lists. Every figure the research
// page prints about these comparisons comes from the records this script writes.
//
//   node scripts/research/wcag-automation-coverage/verify.mjs [--write] [--cache <folder>]
//                                   [--file <json>] [--alfa-modules <node_modules folder>]
//
//   --write          store the results, with today's date, in the JSON's `checks` block.
//                    Without it the script only prints.
//   --alfa-modules   also load an installed copy of Alfa and run it: compare the rules read
//                    as text with the loaded rule objects, and evaluate a few rules on small
//                    documents with nobody answering their questions. Install it first with
//                    `npm install --ignore-scripts @siteimprove/alfa-rules@<version>` in an
//                    empty folder outside the repository, then pass its node_modules folder.
//                    A check that is not run keeps the record and the date it already had.
//
// Checks marked strict compare the dataset with the engine's own material at the same
// version, so any difference is an error and the script exits with code 1. The others
// compare it with a web page that can be older than the release, so differences are
// recorded and printed, not treated as errors.

import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { SOURCES } from "./sources.mjs"
import { REPO_ROOT, cacheDir, criterionFromAxeTag, githubFile, isoDay, npmPackage, pageText, parseArgs, uniqueSorted } from "./util.mjs"
import { extractAxe, extractHtmlcs } from "./engines.mjs"

const args = parseArgs(process.argv.slice(2))
const cache = cacheDir(args)
const file = path.resolve(typeof args.file === "string" ? args.file : path.join(REPO_ROOT, "lib/data/wcag-automation-coverage.json"))
const data = JSON.parse(fs.readFileSync(file, "utf8"))
const engine = (id) => data.engines.find((entry) => entry.id === id)
const today = isoDay()
const USER_AGENT = "wcag-automation-coverage-verify/1.0"

async function get(url, as = "text") {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" })
  if (!response.ok) throw new Error(`GET ${url} returned ${response.status}`)
  return as === "json" ? response.json() : as === "buffer" ? Buffer.from(await response.arrayBuffer()) : response.text()
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const sha256 = (value) => createHash("sha256").update(value).digest("hex")

const records = []
let strictFailures = 0

/** Stores and prints one comparison. `differences` are short strings a reader can follow. */
function record({ id, engineId, version, title, against, url, unit, compared, matched, differences = [], strict = false, details }) {
  const entry = { id, engine: engineId, engineVersion: version ?? null, title, against, url, checkedOn: today, strict, unit, compared, matched, differences, ...(details ? { details } : {}) }
  records.push(entry)
  const clean = differences.length === 0 && matched === compared
  if (strict && !clean) strictFailures += 1
  console.log(`${clean ? "ok  " : strict ? "FAIL" : "note"} ${title}: ${matched} of ${compared} ${unit} match`)
  for (const difference of differences.slice(0, 40)) console.log(`       ${difference}`)
}

/* ------------------------------------------------------------------ */
/* axe-core against its own rule descriptions                          */
/* ------------------------------------------------------------------ */

function parseRuleDescriptions(markdown) {
  const rows = new Map()
  for (const line of markdown.split("\n")) {
    const cells = line.split("|").map((cell) => cell.trim())
    const id = cells[1]?.match(/^\[([a-z0-9-]+)\]\(/)?.[1]
    if (!id) continue
    rows.set(id, { tags: cells[4].split(",").map((tag) => tag.trim()).filter(Boolean), issueType: cells[5].replace(/&nbsp;/g, " ") })
  }
  return rows
}

async function checkAxe({ id, engineId, version, rules, source }) {
  const documented = parseRuleDescriptions(await githubFile(cache, source, "doc/rule-descriptions.md"))
  const differences = []
  let matched = 0
  for (const rule of rules) {
    const row = documented.get(rule.id)
    const problems = []
    if (!row) problems.push("not in the rule descriptions")
    else {
      const expected = rule.engineOutcome === "none stated" ? "" : rule.engineOutcome
      if (row.issueType !== expected) problems.push(`issue type "${expected}" here, "${row.issueType}" there`)
      const documentedCriteria = uniqueSorted(row.tags.map(criterionFromAxeTag).filter(Boolean))
      if (documentedCriteria.join() !== rule.criteria.join()) problems.push(`criteria ${rule.criteria.join(" ") || "none"} here, ${documentedCriteria.join(" ") || "none"} there`)
      for (const flag of ["experimental", "deprecated", "best-practice"]) if (row.tags.includes(flag) !== rule.tags.includes(flag)) problems.push(`tag ${flag} differs`)
    }
    if (problems.length === 0) matched += 1
    else differences.push(`${rule.id}: ${problems.join("; ")}`)
  }
  for (const ruleId of documented.keys()) if (!rules.some((rule) => rule.id === ruleId)) differences.push(`${ruleId}: documented but not extracted`)
  record({
    id,
    engineId,
    version,
    title: `axe-core ${version} against its rule descriptions`,
    against: "doc/rule-descriptions.md at the same release tag: criteria tags, flags and issue type of every rule",
    url: `https://github.com/${source.repo}/blob/${source.tag}/doc/rule-descriptions.md`,
    unit: "rules",
    compared: rules.length,
    matched,
    differences,
    strict: true,
  })
}

await checkAxe({ id: "axe-rule-descriptions", engineId: "axe-core", version: engine("axe-core").version, rules: engine("axe-core").rules, source: SOURCES.axe })
const installed = extractAxe(path.join(REPO_ROOT, "node_modules/axe-core"))
if (installed.facts.version === SOURCES.axeInstalledDocs.tag.replace(/^v/, "")) {
  await checkAxe({ id: "auditor-axe-rule-descriptions", engineId: "accessibility-build", version: installed.facts.version, rules: installed.rules, source: SOURCES.axeInstalledDocs })
} else {
  console.log(`skip axe-core ${installed.facts.version} (installed): pin its docs commit in sources.mjs (axeInstalledDocs)`)
}

/* ------------------------------------------------------------------ */
/* IBM against the rule index in its package and its public list       */
/* ------------------------------------------------------------------ */

const ibm = engine("ibm-equal-access")
const ibmDir = await npmPackage(cache, SOURCES.ibm)
{
  const rows = fs.readFileSync(path.join(ibmDir, "help/rules.csv"), "utf8").split("\n").slice(1).filter(Boolean)
  const toClass = (label) => (label === "Pass" ? null : label === "Violation" ? "Violation" : label.startsWith("Violation") ? "Needs review" : "Recommendation")
  const csv = new Map()
  const differences = []
  for (const row of rows) {
    const match = row.match(/^"([^"]*)","([^"]*)","((?:[^"]|"")*)","((?:[^"]|"")*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"$/)
    if (!match) {
      differences.push(`cannot read CSV row: ${row.slice(0, 80)}`)
      continue
    }
    const [, ruleId, , , , levels, , requirements] = match
    const requirementParts = requirements.split(" | ")
    if (!csv.has(ruleId)) csv.set(ruleId, new Set())
    levels.split(" | ").forEach((level, index) => {
      const label = toClass(level)
      if (!label) return
      for (const number of (requirementParts[index] ?? "").split(",")) csv.get(ruleId).add(`${number}|${label}`)
    })
  }
  // The CSV covers the default rule set, so compare under that rule set's rating.
  let compared = 0
  let matched = 0
  for (const rule of ibm.rules) {
    const published = csv.get(rule.id)
    const classes = (rule.defaultPolicyOutcome ?? rule.engineOutcome).split(", ").filter((label) => label !== "pass only")
    for (const number of [...rule.criteria, ...(rule.otherRequirements ?? [])]) {
      for (const label of classes) {
        compared += 1
        if (published?.has(`${number}|${label}`)) matched += 1
        else differences.push(`${rule.id}: ${number} as ${label} is not in the CSV`)
      }
    }
  }
  record({
    id: "ibm-rules-csv",
    engineId: "ibm-equal-access",
    version: ibm.version,
    title: `IBM Equal Access ${ibm.version} against the rule index in its package`,
    against: `help/rules.csv, ${rows.length} rows: every rule, requirement and result class, under the ${SOURCES.ibm.defaultPolicy} rule set the file covers`,
    url: `https://unpkg.com/${SOURCES.ibm.package}@${SOURCES.ibm.version}/help/rules.csv`,
    unit: "rule, requirement and class combinations",
    compared,
    matched,
    differences,
    strict: true,
  })
}
{
  const page = await get(SOURCES.ibm.publicList)
  const sameAsPackage = sha256(page) === sha256(fs.readFileSync(path.join(ibmDir, "help/rules.html"), "utf8"))
  const body = page.replace(/<svg[\s\S]*?<\/svg>/g, "")
  const section = body.slice(body.indexOf(`<div id="${SOURCES.ibm.policy}"`), body.indexOf('<div id="WCAG_2_1"'))
  const listed = new Map()
  const parts = section.split(/<h2>(\d\.\d\.\d+) [^<]*<\/h2>/)
  for (let index = 1; index < parts.length; index += 2) {
    const rules = parts[index + 1].split(/<bx-list-item><strong>([a-z0-9_]+)<\/strong>/)
    for (let position = 1; position < rules.length; position += 2) {
      const classes = new Set(Array.from(rules[position + 1].matchAll(/<span class="issueLevel">&nbsp;([^<]+)<\/span>/g)).map((match) => match[1].trim()))
      listed.set(`${parts[index]}|${rules[position]}`, classes)
    }
  }
  const ours = new Map()
  for (const rule of ibm.rules) {
    for (const criterion of rule.criteria) {
      const key = `${criterion}|${rule.id}`
      if (!ours.has(key)) ours.set(key, new Set())
      for (const label of rule.engineOutcome.split(", ")) if (label !== "pass only") ours.get(key).add(label)
    }
  }
  const differences = []
  let matched = 0
  const keys = new Set([...listed.keys(), ...Array.from(ours).filter(([, classes]) => classes.size > 0).map(([key]) => key)])
  for (const key of keys) {
    const there = Array.from(listed.get(key) ?? []).sort().join(", ")
    const here = Array.from(ours.get(key) ?? []).sort().join(", ")
    if (there === here) matched += 1
    else differences.push(`${key.replace("|", " ")}: ${here || "nothing"} here, ${there || "nothing"} in IBM's list`)
  }
  record({
    id: "ibm-public-list",
    engineId: "ibm-equal-access",
    version: ibm.version,
    title: `IBM Equal Access ${ibm.version} against IBM's public rule list`,
    against: `the ${SOURCES.ibm.policy} section of IBM's rule list: the result classes of every rule under every criterion`,
    url: SOURCES.ibm.publicList,
    unit: "rule entries",
    compared: keys.size,
    matched,
    differences,
    details: { sameFileAsInPackage: sameAsPackage, criteriaListed: new Set(Array.from(listed.keys()).map((key) => key.split("|")[0])).size },
  })
}

/* ------------------------------------------------------------------ */
/* HTML_CodeSniffer: the fork against Squiz's release and Squiz's table */
/* ------------------------------------------------------------------ */

const htmlcs = engine("html-codesniffer")
{
  const upstreamDir = await npmPackage(cache, SOURCES.htmlcsUpstream)
  const forkDir = await npmPackage(cache, SOURCES.htmlcs)
  const upstream = extractHtmlcs(upstreamDir, SOURCES.htmlcs.defaultStandard)
  const summarise = (rules) => {
    const groups = new Map()
    for (const rule of rules) {
      const key = `${rule.criteria[0]} ${rule.default ? "default" : "not default"}`
      if (!groups.has(key)) groups.set(key, new Set())
      groups.get(key).add(rule.engineOutcome)
    }
    return new Map(Array.from(groups, ([key, levels]) => [key, Array.from(levels).sort().join(",")]))
  }
  const fork = summarise(htmlcs.rules)
  const original = summarise(upstream.rules)
  const differences = []
  let matched = 0
  const keys = new Set([...fork.keys(), ...original.keys()])
  for (const key of keys) {
    if (fork.get(key) === original.get(key)) matched += 1
    else differences.push(`${key}: ${fork.get(key) ?? "nothing"} in the fork, ${original.get(key) ?? "nothing"} in ${SOURCES.htmlcsUpstream.version}`)
  }
  const ids = (rules) => new Set(rules.map((rule) => `${rule.id} (${rule.engineOutcome})`))
  const forkIds = ids(htmlcs.rules)
  const upstreamIds = ids(upstream.rules)
  // Which files under Standards/ differ between the two packages.
  const list = (dir, base = dir, found = []) => {
    for (const entry of fs.readdirSync(dir).sort()) {
      const full = path.join(dir, entry)
      if (fs.statSync(full).isDirectory()) list(full, base, found)
      else found.push(path.relative(base, full))
    }
    return found
  }
  const forkFiles = list(path.join(forkDir, "Standards"))
  const upstreamFiles = list(path.join(upstreamDir, "Standards"))
  const changedFiles = Array.from(new Set([...forkFiles, ...upstreamFiles])).filter((name) => {
    const a = path.join(forkDir, "Standards", name)
    const b = path.join(upstreamDir, "Standards", name)
    return !fs.existsSync(a) || !fs.existsSync(b) || fs.readFileSync(a, "utf8") !== fs.readFileSync(b, "utf8")
  })
  record({
    id: "htmlcs-fork-against-upstream",
    engineId: "html-codesniffer",
    version: htmlcs.version,
    title: `HTML_CodeSniffer ${htmlcs.version} (Pa11y's fork) against Squiz's ${SOURCES.htmlcsUpstream.version}`,
    against: `the same extraction run on Squiz's ${SOURCES.htmlcsUpstream.package}@${SOURCES.htmlcsUpstream.version}: the message levels of every criterion, inside and outside the default standard`,
    url: `https://www.npmjs.com/package/${SOURCES.htmlcsUpstream.package}/v/${SOURCES.htmlcsUpstream.version}`,
    unit: "criterion groups",
    compared: keys.size,
    matched,
    differences,
    strict: true,
    details: {
      upstreamVersion: SOURCES.htmlcsUpstream.version,
      filesCompared: new Set([...forkFiles, ...upstreamFiles]).size,
      filesChanged: changedFiles,
      messagesOnlyInFork: Array.from(forkIds).filter((entry) => !upstreamIds.has(entry)),
      messagesOnlyUpstream: Array.from(upstreamIds).filter((entry) => !forkIds.has(entry)),
    },
  })
}
{
  // Squiz's table has one row per message, with the level it has in each of the three standards.
  const page = await get(SOURCES.htmlcs.standardsTable)
  const rowPattern =
    /<td headers="levela_[^"]*" class="a ?[a-z]*">([^<]*)<\/td><td headers="levelaa_[^"]*" class="aa ?[a-z]*">([^<]*)<\/td><td headers="levelaaa_[^"]*" class="aaa ?[a-z]*">([^<]*)<\/td>[\s\S]*?<div class="fullcode">\[Standard\]\.Principle\d\.Guideline\d_\d\.([^<]+)<\/div>/g
  const documented = Array.from(page.matchAll(rowPattern)).map((match) => {
    const full = match[4].replace(/&amp;/g, "&").trim()
    const dot = full.indexOf(".")
    return { sniff: full.slice(0, dot), code: full.slice(dot + 1), levels: { WCAG2A: match[1].trim().toLowerCase(), WCAG2AA: match[2].trim().toLowerCase(), WCAG2AAA: match[3].trim().toLowerCase() } }
  })
  if (documented.length === 0) throw new Error("HTML_CodeSniffer: no rows read from Squiz's standards table")
  const differences = []
  const notFound = []
  let foundMessages = 0
  let compared = 0
  let matched = 0
  for (const row of documented) {
    const criterion = row.sniff.match(/^(\d+)_(\d+)_(\d+)/)?.slice(1).join(".")
    // The same criterion and the same message code. A sniff can be split in the source (1_3_1_A, 1_4_3_F24).
    const candidates = htmlcs.rules.filter((rule) => rule.criteria[0] === criterion && rule.id.slice(rule.sniff.length + 1) === row.code)
    if (candidates.length === 0) {
      notFound.push(`${row.sniff}.${row.code}`)
      continue
    }
    foundMessages += 1
    for (const [standard, level] of Object.entries(row.levels)) {
      if (!level) continue
      compared += 1
      if (candidates.some((rule) => rule.engineOutcome === level && rule.standards.includes(standard))) matched += 1
      else {
        const here = candidates.filter((rule) => rule.standards.includes(standard)).map((rule) => rule.engineOutcome)
        differences.push(`${row.sniff}.${row.code} in ${standard}: ${level} in Squiz's table, ${here.length > 0 ? here.join(" or ") : "not in that standard"} in ${htmlcs.version}`)
      }
    }
  }
  record({
    id: "htmlcs-standards-table",
    engineId: "html-codesniffer",
    version: htmlcs.version,
    title: `HTML_CodeSniffer ${htmlcs.version} against Squiz's standards table`,
    against: "Squiz's published table of messages: for each message found under the same criterion and code, its level in each of the three standards",
    url: SOURCES.htmlcs.standardsTable,
    unit: "level cells",
    compared,
    matched,
    differences,
    details: {
      messagesInTable: documented.length,
      messagesFound: foundMessages,
      messagesNotFound: notFound,
      criteriaInTable: new Set(documented.map((row) => row.sniff.match(/^(\d+_\d+_\d+)/)?.[1])).size,
    },
  })
}

/* ------------------------------------------------------------------ */
/* Lighthouse                                                          */
/* ------------------------------------------------------------------ */

const lighthouse = engine("lighthouse")
{
  const axeById = new Map(engine("axe-core").rules.map((rule) => [rule.id, rule]))
  const audits = lighthouse.rules.filter((rule) => rule.mode !== "manual")
  const differences = []
  let matched = 0
  for (const audit of audits) {
    const axeRule = axeById.get(audit.id)
    const problems = []
    if (!axeRule) problems.push("no axe-core rule of that name")
    else if (axeRule.criteria.join() !== audit.criteria.join()) problems.push("criteria differ from the axe-core rule")
    if (audit.defaultNote === "the axe-core rule is switched off") problems.push("listed as an audit, but the gatherer switches the rule off")
    if (audit.mode === "binary" && audit.outcome === "none") problems.push("a pass or fail audit on a rule that cannot report a failure")
    if (problems.length === 0) matched += 1
    else differences.push(`${audit.id}: ${problems.join("; ")}`)
  }
  if (lighthouse.facts.bundledAxe !== engine("axe-core").version) differences.push(`bundles axe-core ${lighthouse.facts.bundledAxe}, but the axe-core table is ${engine("axe-core").version}`)
  record({
    id: "lighthouse-axe-rules",
    engineId: "lighthouse",
    version: lighthouse.version,
    title: `Lighthouse ${lighthouse.version} audits against the axe-core rules they report`,
    against: `axe-core ${lighthouse.facts.bundledAxe}, the version this release bundles: every audit names a rule that exists, is run, and can give the result the audit reports`,
    url: `https://github.com/${SOURCES.lighthouse.repo}/tree/${SOURCES.lighthouse.tag}/core/audits/accessibility`,
    unit: "audits",
    compared: audits.length,
    matched,
    differences,
    strict: true,
  })
}
{
  const page = await get(SOURCES.lighthouse.scoringPage)
  const listed = new Map()
  for (const row of page.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g)) {
    const id = row[1].match(/href="[^"]*\/([a-z0-9-]+)\/?(?:\?[^"]*)?"/)?.[1]
    const weight = row[2].replace(/<[^>]+>/g, "").trim()
    if (id && /^\d+$/.test(weight)) listed.set(id, Number(weight))
  }
  if (listed.size === 0) throw new Error("Lighthouse: no audits read from Google's scoring page")
  const ours = new Map(lighthouse.rules.filter((rule) => rule.mode !== "manual").map((rule) => [rule.id, rule.weight]))
  const differences = []
  let matched = 0
  for (const [id, weight] of listed) {
    if (!ours.has(id)) differences.push(`${id}: on Google's page, not an audit in ${lighthouse.version}`)
    else if (ours.get(id) !== weight) differences.push(`${id}: weight ${weight} on Google's page, ${ours.get(id)} in ${lighthouse.version}`)
    else matched += 1
  }
  record({
    id: "lighthouse-scoring-page",
    engineId: "lighthouse",
    version: lighthouse.version,
    title: `Lighthouse ${lighthouse.version} against Google's accessibility scoring page`,
    against: "the audits and weights Google lists for people: each listed audit's name and weight",
    url: SOURCES.lighthouse.scoringPage,
    unit: "listed audits",
    compared: listed.size,
    matched,
    differences,
    details: {
      pageLastUpdated: pageText(page).match(/Last updated (\d{4}-\d{2}-\d{2})/)?.[1] ?? null,
      auditsNotOnPage: Array.from(ours.keys()).filter((id) => !listed.has(id)),
    },
  })
}

/* ------------------------------------------------------------------ */
/* WAVE: the list endpoint against the per-item documentation          */
/* ------------------------------------------------------------------ */

const WAVE_SAMPLE = [
  "alt_missing", "label_missing", "contrast", "language_missing", "title_invalid", "link_empty", "button_empty", "meta_refresh",
  "blink", "th_empty", "aria_reference_broken", "heading_skipped", "link_suspicious", "tabindex", "audio_video", "youtube_video",
  "html5_video_audio", "event_handler", "accesskey", "fieldset_missing", "aria_live_region", "lang", "heading_empty", "aria_menu_broken",
]
{
  const wave = engine("wave")
  const differences = []
  const criteria = new Set()
  let matched = 0
  for (const id of WAVE_SAMPLE) {
    const ours = wave.rules.find((rule) => rule.id === id)
    if (!ours) {
      differences.push(`${id}: not in the item list`)
      continue
    }
    const item = await get(`${SOURCES.wave.itemUrl}${id}`, "json")
    const theirs = uniqueSorted((item.guidelines ?? []).map((guideline) => String(guideline.name).match(/^(\d\.\d\.\d{1,2})/)?.[1]).filter(Boolean))
    ours.criteria.forEach((criterion) => criteria.add(criterion))
    if (item.type === ours.type && theirs.join() === ours.criteria.join()) matched += 1
    else differences.push(`${id}: ${ours.type} ${ours.criteria.join(" ")} here, ${item.type} ${theirs.join(" ")} in its own documentation`)
    await pause(300)
  }
  record({
    id: "wave-item-documentation",
    engineId: "wave",
    version: wave.source.sha256,
    title: "WAVE item list against the documentation of single items",
    against: "WebAIM's documentation for a sample of items, one request each: the item's type and its guidelines",
    url: `${SOURCES.wave.itemUrl}${WAVE_SAMPLE[0]}`,
    unit: "items",
    compared: WAVE_SAMPLE.length,
    matched,
    differences,
    details: { criteriaCovered: criteria.size },
  })
}

/* ------------------------------------------------------------------ */
/* Siteimprove Alfa                                                    */
/* ------------------------------------------------------------------ */

const alfa = engine("alfa")
const ALFA_PAGE_SAMPLE = ["R1", "R2", "R4", "R8", "R9", "R10", "R11", "R14", "R27", "R44", "R46", "R47", "R62", "R65", "R66", "R69", "R84", "R91", "R95", "R111", "R113"]
{
  const differences = []
  const extra = []
  const criteria = new Set()
  let matched = 0
  for (const key of ALFA_PAGE_SAMPLE) {
    const rule = alfa.rules.find((entry) => entry.id === `SIA-${key}`)
    const text = pageText(await get(`${SOURCES.alfa.rulePage}sia-${key.toLowerCase()}`))
    const start = text.indexOf("Accessibility requirements")
    const end = text.indexOf("Description", start)
    const section = start === -1 ? "" : text.slice(start, end === -1 ? start + 600 : end)
    const theirs = uniqueSorted(Array.from(section.matchAll(/(?:^|\s)(\d\.\d\.\d{1,2})\s+[A-Z]/g)).map((match) => match[1]))
    rule.criteria.forEach((criterion) => criteria.add(criterion))
    if (theirs.join() === rule.criteria.join()) matched += 1
    else {
      differences.push(`${rule.id}: ${rule.criteria.join(", ") || "none"} in the package, ${theirs.join(", ") || "none"} on Siteimprove's page`)
      extra.push({ rule: rule.id, onlyOnPage: theirs.filter((criterion) => !rule.criteria.includes(criterion)), onlyInPackage: rule.criteria.filter((criterion) => !theirs.includes(criterion)) })
    }
    await pause(250)
  }
  record({
    id: "alfa-rule-pages",
    engineId: "alfa",
    version: alfa.version,
    title: `Siteimprove Alfa ${alfa.version} against Siteimprove's rule pages`,
    against: "the accessibility requirements Siteimprove's public page lists for a sample of rules",
    url: SOURCES.alfa.rulePage,
    unit: "rule pages",
    compared: ALFA_PAGE_SAMPLE.length,
    matched,
    differences,
    details: { criteriaCovered: criteria.size, mappingDiffers: extra },
  })
}

if (typeof args["alfa-modules"] === "string") {
  const base = pathToFileURL(`${path.resolve(args["alfa-modules"])}/@siteimprove/`).href
  const { Rules, experimentalRules, deprecatedRules, alfaVersion } = await import(`${base}alfa-rules/dist/index.js`)
  if (alfaVersion !== alfa.version) throw new Error(`The installed Alfa is ${alfaVersion}, the dataset has ${alfa.version}`)
  {
    // The export key is the folder name without "sia-": R1, ER8, DR3.
    const loaded = new Map()
    const add = (entries, set) => {
      for (const [key, rule] of entries) {
        const json = rule.toJSON()
        loaded.set(`SIA-${key}`, { set, uri: json.uri, criteria: uniqueSorted(json.requirements.filter((requirement) => requirement.type === "criterion").map((requirement) => requirement.chapter)) })
      }
    }
    add(Rules, "stable")
    add(Object.entries(experimentalRules), "experimental")
    add(Object.entries(deprecatedRules), "deprecated")
    const differences = []
    let matched = 0
    for (const rule of alfa.rules) {
      const live = loaded.get(rule.id)
      const problems = []
      if (!live) problems.push("not exported by the installed package")
      else {
        if (live.uri !== rule.uri) problems.push("URI differs")
        if (live.criteria.join() !== rule.criteria.join()) problems.push(`criteria ${rule.criteria.join(" ")} here, ${live.criteria.join(" ")} in the loaded rule`)
        const set = rule.defaultNote === "deprecated" || rule.defaultNote === "experimental" ? rule.defaultNote : "stable"
        if (live.set !== set) problems.push(`${set} here, ${live.set} in the package`)
      }
      if (problems.length === 0) matched += 1
      else differences.push(`${rule.id}: ${problems.join("; ")}`)
    }
    for (const id of loaded.keys()) if (!alfa.rules.some((rule) => rule.id === id)) differences.push(`${id}: exported by the package but not extracted`)
    record({
      id: "alfa-loaded-package",
      engineId: "alfa",
      version: alfa.version,
      title: `Siteimprove Alfa ${alfa.version} rules read as text against the loaded package`,
      against: "the rule objects of an installed copy of the package: each rule's URI, criteria and export",
      url: `https://www.npmjs.com/package/${SOURCES.alfa.package}/v/${SOURCES.alfa.version}`,
      unit: "rules",
      compared: alfa.rules.length,
      matched,
      differences,
      strict: true,
    })
  }
  {
    // A run with nobody answering: small documents, no oracle. It should agree with how each rule is classified.
    const { h } = await import(`${base}alfa-dom/dist/index.js`)
    const { Device } = await import(`${base}alfa-device/dist/index.js`)
    const { Page } = await import(`${base}alfa-web/dist/index.js`)
    const { Request, Response } = await import(`${base}alfa-http/dist/index.js`)
    const page = (children) => Page.of(Request.empty(), Response.empty(), h.document([h("html", { lang: "en" }, [h("head", {}, [h("title", {}, ["Test"])]), h("body", {}, children)])]), Device.standard())
    const grey = () => [h("p", {}, ["Some text in English"], { color: "#999", "background-color": "#fff" })]
    const video = () => [h("video", { src: "foo.mp4", controls: true })]
    const audio = (attributes) => () => [h("audio", { src: "foo.mp3", ...attributes })]
    const links = () => [h("p", {}, [h("a", { href: "a.html" }, ["Read more"]), " and ", h("a", { href: "b.html" }, ["Read more"])])]
    const cases = [
      ["R69", "grey text (#999) on white", grey],
      ["R66", "grey text (#999) on white", grey],
      ["R22", "a video element with a source", video],
      ["R24", "a video element with a source", video],
      ["R27", "a video element with a source", video],
      ["R35", "a video element with a source", video],
      ["R37", "a video element with a source", video],
      ["R38", "a video element with a source", video],
      ["R30", "an audio element with a source", audio({ controls: true })],
      ["R50", "an audio element that plays on load", audio({ autoplay: true })],
      ["R39", "an image whose alt text is its file name", () => [h("img", { src: "foo.jpg", alt: "foo.jpg" })]],
      ["R41", "two links with one name and different targets", links],
      ["R81", "two links with one name and different targets", links],
      ["R15", "two frames with one name and different sources", () => [h("iframe", { src: "a.html", title: "Frame" }), h("iframe", { src: "b.html", title: "Frame" })]],
    ]
    // What a run with no answers must look like for each classification.
    const agrees = {
      fails: (found) => found.includes("failed"),
      asks: (found) => found.includes("cantTell") && !found.includes("failed"),
      silent: (found) => found.every((outcome) => outcome === "inapplicable" || outcome === "passed"),
      unknown: (found) => !found.includes("failed"),
    }
    const differences = []
    const outcomes = []
    let matched = 0
    for (const [key, label, build] of cases) {
      const rule = Rules.get(key).getOr(null) ?? experimentalRules[key]
      const found = Array.from(new Set(Array.from(await rule.evaluate(page(build()))).map((outcome) => outcome.toJSON().outcome)))
      const classified = alfa.rules.find((entry) => entry.id === `SIA-${key}`)
      outcomes.push({ rule: `SIA-${key}`, document: label, outcomes: found, classifiedAs: classified.unaided })
      if (agrees[classified.unaided](found)) matched += 1
      else differences.push(`SIA-${key} on ${label}: ${found.join(", ")} with no answers, classified as ${classified.unaided}`)
    }
    record({
      id: "alfa-unanswered-run",
      engineId: "alfa",
      version: alfa.version,
      title: `Siteimprove Alfa ${alfa.version} run with nobody answering its questions`,
      against: "the outcome each rule gives on a small document with no oracle, against how the dataset classifies the rule",
      url: `https://www.npmjs.com/package/${SOURCES.alfa.package}/v/${SOURCES.alfa.version}`,
      unit: "rules",
      compared: cases.length,
      matched,
      differences,
      strict: true,
      details: { outcomes },
    })
  }
} else {
  console.log("skip Siteimprove Alfa, loaded package and unanswered run: pass --alfa-modules <node_modules folder>")
}

/* ------------------------------------------------------------------ */
/* W3C: ACT rules page, and the sentences the auditor notes quote      */
/* ------------------------------------------------------------------ */

{
  const page = await get(data.act.source.page)
  const parts = page.split(/<h3 class="sc-handle"><a href="[^"]*">(\d\.\d\.\d+) [^<]*<\/a><\/h3>/)
  const approved = data.act.rules.filter((rule) => rule.status === "approved")
  const differences = []
  let matched = 0
  let compared = 0
  const listedApproved = new Set()
  for (let index = 1; index < parts.length; index += 2) {
    const criterion = parts[index]
    // A section ends at the next guideline heading, or at the list of ARIA rules after the last criterion.
    const body = parts[index + 1].split("<h2")[0]
    const there = new Set(Array.from(body.matchAll(/<li class="act-rule" data-status="([a-z]+)"[^>]*>\s*<a href="\/WAI\/standards-guidelines\/act\/rules\/([a-z0-9]{6})\//g)).filter((match) => match[1] === "approved").map((match) => match[2]))
    there.forEach((id) => listedApproved.add(id))
    const here = new Set(approved.filter((rule) => rule.criteria.includes(criterion) || rule.secondaryCriteria.includes(criterion)).map((rule) => rule.id))
    compared += 1
    if (Array.from(there).sort().join() === Array.from(here).sort().join()) matched += 1
    else differences.push(`${criterion}: ${Array.from(here).sort().join(" ") || "none"} here, ${Array.from(there).sort().join(" ") || "none"} on W3C's page`)
  }
  if (compared === 0) throw new Error("ACT: no criteria read from W3C's rules page")
  record({
    id: "act-rules-page",
    engineId: "act",
    version: data.act.source.commit,
    title: "W3C ACT Rules against W3C's rules page",
    against: "the approved rules W3C's page lists under each success criterion, which includes rules that name the criterion as a secondary requirement",
    url: data.act.source.page,
    unit: "criteria",
    compared,
    matched,
    differences,
    strict: true,
  })
}
{
  const own = engine("accessibility-build")
  const quotes = []
  for (const rule of own.rules) {
    for (const item of [...(rule.adjusted?.evidence ?? []), ...(rule.caveatEvidence ?? [])]) {
      if (item.kind === "w3c" && !quotes.some((entry) => entry.url === item.url && entry.quote === item.quote)) quotes.push({ rule: rule.id, url: item.url, quote: item.quote })
    }
  }
  const differences = []
  let matched = 0
  for (const entry of quotes) {
    // Compared without spaces: dropping a page's tags leaves stray spaces around brackets and links.
    const squeeze = (value) => value.replace(/\s+/g, "")
    const text = squeeze(pageText(await get(entry.url.split("#")[0])))
    if (text.includes(squeeze(entry.quote))) matched += 1
    else differences.push(`${entry.rule}: the sentence quoted from ${entry.url} is no longer on that page`)
    await pause(250)
  }
  record({
    id: "auditor-w3c-quotes",
    engineId: "accessibility-build",
    version: own.source.axeCore.version,
    title: "The W3C sentences behind the stricter reading of this site's auditor",
    against: "each W3C page quoted in auditor-notes.mjs: the quoted sentence is on the page",
    url: quotes[0]?.url ?? "https://www.w3.org/TR/WCAG22/",
    unit: "quoted sentences",
    compared: quotes.length,
    matched,
    differences,
    strict: true,
    details: { pages: Array.from(new Set(quotes.map((entry) => entry.url))) },
  })
}

/* ------------------------------------------------------------------ */
/* Are the pinned versions still the latest?                           */
/* ------------------------------------------------------------------ */

{
  const pinned = [SOURCES.axe, SOURCES.htmlcs, SOURCES.htmlcsUpstream, SOURCES.ibm, SOURCES.lighthouse, SOURCES.pa11y, SOURCES.alfa]
  const differences = []
  const latest = {}
  let matched = 0
  for (const source of pinned) {
    const tags = await get(`https://registry.npmjs.org/-/package/${source.package.replace("/", "%2f")}/dist-tags`, "json")
    latest[source.package] = { pinned: source.version, latest: tags.latest }
    if (tags.latest === source.version) matched += 1
    else differences.push(`${source.package}: ${source.version} is pinned, ${tags.latest} is the latest on npm`)
  }
  record({
    id: "latest-versions",
    engineId: "all",
    version: null,
    title: "Pinned versions against the latest on npm",
    against: "the version npm serves as latest for each pinned package",
    url: "https://registry.npmjs.org/",
    unit: "packages",
    compared: pinned.length,
    matched,
    differences,
    details: { latest },
  })
}

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

if (args.write) {
  // A check that did not run this time keeps the record, and the date, it had.
  const kept = (data.checks?.items ?? []).filter((item) => !records.some((entry) => entry.id === item.id))
  data.checks = { ranOn: today, generatedBy: "scripts/research/wcag-automation-coverage/verify.mjs", datasetExtractedOn: data.extractedOn, items: [...records, ...kept] }
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
  console.log(`\nWrote ${records.length} checks to ${path.relative(REPO_ROOT, file)}${kept.length > 0 ? `, kept ${kept.length} from ${kept.map((item) => item.checkedOn).sort()[0]}` : ""}.`)
}

console.log(strictFailures === 0 ? "\nEvery strict check passed." : `\n${strictFailures} strict check${strictFailures === 1 ? "" : "s"} failed.`)
process.exit(strictFailures === 0 ? 0 : 1)
