#!/usr/bin/env node
// Builds lib/data/wcag-automation-coverage.json: which automated accessibility
// testing engines have a rule for which WCAG success criterion, read from each
// engine's own rule metadata at a pinned version.
//
//   node scripts/research/wcag-automation-coverage/extract.mjs
//
// Options:
//   --cache <folder>   where downloads are kept (default: the system temp folder).
//                      Must be outside the repository.
//   --date <ISO date>  the extraction date to record (default: today).
//   --refresh-wave     fetch WAVE's item documentation and help page again instead
//                      of using the cached copies.
//   --out <file>       write somewhere other than lib/data/wcag-automation-coverage.json.
//
// Needs Node 22.18 or later (it imports two TypeScript files of the URL auditor
// directly), the `tar` command, and network access to registry.npmjs.org,
// raw.githubusercontent.com and wave.webaim.org. It installs nothing: packages
// are downloaded as tarballs, checked against the sha512 pinned in sources.mjs
// and unpacked into the cache folder. Two of them (axe-core and IBM's
// accessibility-checker-engine) are then loaded in Node to read their rule
// objects; the others are read as text.
//
// The criteria themselves are not in the output. The page joins this file with
// lib/wcag-data.ts at render, so a criterion count is never stored here.
//
// The output's `checks` block is not written here. verify.mjs --write fills it
// with the comparisons against each vendor's own lists and the day they were
// made, and this script carries the block over unchanged, so a new extraction
// never claims a check that nobody redid.

import fs from "node:fs"
import path from "node:path"
import { SOURCES, npmTarballUrl, rawUrl, treeUrl } from "./sources.mjs"
import { REPO_ROOT, cacheDir, cached, githubFile, isoDay, npmPackage, pageText, parseArgs, sha256Hex } from "./util.mjs"
import { extractAct, extractAlfa, extractAxe, extractHtmlcs, extractIbm, extractLighthouse, extractOwnAuditor, extractWave, readPa11yDefaults } from "./engines.mjs"

const args = parseArgs(process.argv.slice(2))
const cache = cacheDir(args)
const extractedOn = typeof args.date === "string" ? args.date : isoDay()
const outFile = path.resolve(typeof args.out === "string" ? args.out : path.join(REPO_ROOT, "lib/data/wcag-automation-coverage.json"))
const refreshWave = Boolean(args["refresh-wave"])

const npmSource = (source, read) => ({
  kind: "npm package",
  package: source.package,
  version: source.version,
  url: npmTarballUrl(source),
  integrity: source.integrity,
  repository: treeUrl(source),
  read,
})
// `publishedBasis` reads as the start of a phrase that ends with the date.
const published = (source, basis = "published to npm on") => ({ published: source.published, publishedBasis: basis })

/* ---- axe-core, at the pinned release ---- */
const axeDir = await npmPackage(cache, SOURCES.axe)
const axe = extractAxe(axeDir)
if (axe.facts.version !== SOURCES.axe.version) throw new Error(`axe-core reports ${axe.facts.version}, expected ${SOURCES.axe.version}`)
const axeChangelog = await githubFile(cache, SOURCES.axe, "CHANGELOG.md")
const axeChangelogDate = axeChangelog.match(new RegExp(`^#+ \\[${SOURCES.axe.version.replace(/\./g, "\\.")}\\]\\([^)]*\\) \\((\\d{4}-\\d{2}-\\d{2})\\)`, "m"))?.[1] ?? null

/* ---- Lighthouse ---- */
const lighthouse = await extractLighthouse((file) => githubFile(cache, SOURCES.lighthouse, file), axe.rules, axe.facts.version)

/* ---- WAVE ---- */
const waveBuffer = await cached(cache, "wave/docs.json", SOURCES.wave.url, { refresh: refreshWave })
const waveFetchedOn = isoDay(fs.statSync(path.join(cache, "wave/docs.json")).mtime)
const wave = extractWave(JSON.parse(waveBuffer.toString("utf8")))
// The classification of WAVE's item types rests on two phrases of WAVE's help. Stop if they have gone.
const waveHelp = pageText((await cached(cache, "wave/help.html", SOURCES.wave.helpUrl, { refresh: refreshWave })).toString("utf8"))
for (const phrase of SOURCES.wave.helpPhrases) {
  if (!waveHelp.includes(phrase)) throw new Error(`WAVE: its help page no longer says "${phrase}". Read ${SOURCES.wave.helpUrl} and decide again how its item types are counted.`)
}
const waveHelpReadOn = isoDay(fs.statSync(path.join(cache, "wave/help.html")).mtime)

/* ---- IBM Equal Access ---- */
const ibmDir = await npmPackage(cache, SOURCES.ibm)
const ibm = extractIbm(ibmDir, SOURCES.ibm.policy, SOURCES.ibm.defaultPolicy)
const policyName = (id) => ibm.facts.policies.find((policy) => policy.id === id)?.name ?? id
// IBM's own words for its three result types, from the checker's user guide.
const ibmGuide = await githubFile(cache, SOURCES.ibm, SOURCES.ibm.definitionsFile)
const ibmDefinition = (label) => {
  const text = ibmGuide.match(new RegExp(`<strong>\\s*${label}</strong>\\s*-\\s*([^<\\n]+)`))?.[1]?.trim()
  if (!text) throw new Error(`IBM: no definition of "${label}" found in ${SOURCES.ibm.definitionsFile}`)
  return text
}
const ibmDefinitions = { violation: ibmDefinition("Violation"), needsReview: ibmDefinition("Needs review"), recommendation: ibmDefinition("Recommendation") }
const ibmReadme = await githubFile(cache, SOURCES.ibm, SOURCES.ibm.checkerReadme)
if (!ibmReadme.includes(`\`${SOURCES.ibm.defaultPolicy}\` policy`)) throw new Error(`IBM: ${SOURCES.ibm.checkerReadme} no longer names ${SOURCES.ibm.defaultPolicy} as the default policy`)

/* ---- HTML_CodeSniffer, and Pa11y's defaults for it ---- */
const htmlcsDir = await npmPackage(cache, SOURCES.htmlcs)
const htmlcs = extractHtmlcs(htmlcsDir, SOURCES.htmlcs.defaultStandard)
const pa11y = await readPa11yDefaults((file) => githubFile(cache, SOURCES.pa11y, file))
if (pa11y.version !== SOURCES.pa11y.version) throw new Error(`Pa11y: read ${pa11y.version}, expected ${SOURCES.pa11y.version}`)
if (pa11y.loads !== SOURCES.htmlcs.package) throw new Error(`Pa11y ${pa11y.version} loads ${pa11y.loads}, not ${SOURCES.htmlcs.package}`)
// The sentences about the default run below state these facts. Stop if a new version changes them.
const shown = htmlcs.facts.auditorShowsAtFirst
if (!(shown.error && shown.warning && !shown.notice)) throw new Error("HTML_CodeSniffer: its auditor's first-run display changed. Rewrite the defaultRun text in extract.mjs.")
if (pa11y.defaultStandard !== SOURCES.htmlcs.defaultStandard || pa11y.includesWarnings || pa11y.includesNotices) throw new Error("Pa11y: its defaults changed. Rewrite the defaultRun text in extract.mjs.")

/* ---- Siteimprove Alfa ---- */
const alfaDir = await npmPackage(cache, SOURCES.alfa)
const alfaImplementation = JSON.parse(await githubFile(cache, SOURCES.act, SOURCES.act.alfaImplementation))
const alfa = await extractAlfa(alfaDir, {
  implementation: alfaImplementation,
  readTest: (dir) => githubFile(cache, SOURCES.alfa, `packages/alfa-rules/test/${dir}/rule.spec.tsx`, { optional: true }),
})

/* ---- This site's URL auditor, with the axe-core version installed in this repository ---- */
const installedAxeDir = path.join(REPO_ROOT, "node_modules/axe-core")
const installedAxe = extractAxe(installedAxeDir)
const lock = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package-lock.json"), "utf8")).packages["node_modules/axe-core"]
if (lock.version !== installedAxe.facts.version) throw new Error(`node_modules has axe-core ${installedAxe.facts.version} but package-lock.json pins ${lock.version}. Run npm ci first.`)
const own = await extractOwnAuditor(installedAxe.rules)
const needs = own.facts.stepNeedsSeconds

/* ---- W3C ACT Rules ---- */
const act = extractAct(JSON.parse(await githubFile(cache, SOURCES.act, SOURCES.act.path)))

// The comparisons verify.mjs --write recorded stay as they are, with their own dates.
const previous = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {}

const dataset = {
  name: "WCAG 2.2 success criteria and the rules of automated testing engines",
  schemaVersion: 2,
  extractedOn,
  generatedBy: "scripts/research/wcag-automation-coverage/extract.mjs",
  note: "Each engine's rules, the WCAG success criteria the engine itself maps them to, and what kind of result each rule can report, read from the engine's own material at the version named. A rule covers one slice of a criterion. A failure rule for a criterion does not mean the criterion is fully tested.",
  counting: "A rule is counted when the engine itself maps it to a criterion, whatever the engine calls it, and no rule is counted without such a mapping. So IBM's recommendations and WAVE's features count as review, and axe-core's best-practice rules, which name no criterion, do not appear.",
  outcomes: {
    failure: "The rule can report a definite failure with nobody's help.",
    review: "The rule can only raise something short of a failure: a needs-review result, a warning, a notice, an alert, a recommendation, an item to verify or a question.",
    none: "The rule exists, but its metadata shows no way for it to report.",
  },
  engines: [
    {
      id: "axe-core",
      name: "axe-core",
      maker: "Deque Systems",
      version: axe.facts.version,
      ...published(SOURCES.axe),
      ...(axeChangelogDate && axeChangelogDate !== SOURCES.axe.published ? { changelogDate: axeChangelogDate } : {}),
      licence: SOURCES.axe.licence,
      source: npmSource(SOURCES.axe, "axe.getRules() for ids and tags, and the rule and check metadata in axe.js for default state and result types"),
      mapping: "Rule tags such as wcag111 (1.1.1). A rule tagged best-practice names no criterion, so it is not in the matrix.",
      defaultRun: "axe.run() with no options. Rules shipped disabled, and rules tagged experimental or deprecated, do not run.",
      outcomeBasis: "A rule can report a failure when it is not marked reviewOnFail and one of its checks has a fail message. It can report needs review when a check has an incomplete message or the rule is reviewOnFail. This is the method axe-core's build uses for the Issue Type column of its rule descriptions.",
      facts: axe.facts,
      rules: axe.rules,
    },
    {
      id: "html-codesniffer",
      name: "HTML_CodeSniffer",
      maker: "Squiz, in the fork the Pa11y project maintains",
      version: SOURCES.htmlcs.version,
      ...published(SOURCES.htmlcs),
      licence: SOURCES.htmlcs.licence,
      source: npmSource(SOURCES.htmlcs, "Every HTMLCS.addMessage call in Standards/WCAG2AAA/Sniffs, the sniff lists of the WCAG2A, WCAG2AA and WCAG2AAA rulesets, and the first-run display settings in Auditor/HTMLCSAuditor.js"),
      usedBy: {
        name: "Pa11y",
        version: pa11y.version,
        published: SOURCES.pa11y.published,
        repository: treeUrl(SOURCES.pa11y),
        read: "package.json, lib/pa11y.js and lib/runners/htmlcs.js at the pinned commit",
        loads: pa11y.loads,
        requires: pa11y.requires,
        defaultRunner: pa11y.defaultRunner,
        defaultStandard: pa11y.defaultStandard,
        includesWarnings: pa11y.includesWarnings,
        includesNotices: pa11y.includesNotices,
      },
      upstream: { name: "Squiz", package: SOURCES.htmlcsUpstream.package, version: SOURCES.htmlcsUpstream.version, published: SOURCES.htmlcsUpstream.published },
      mapping: "One sniff file per success criterion: the file name is the criterion. The rulesets describe themselves as WCAG 2.1.",
      defaultRun: `The ${SOURCES.htmlcs.defaultStandard} standard: every message of every sniff in it, as the engine returns them. Sniffs that are only in another standard are not part of the default run. Tools built on the engine show less: its own auditor hides notices at first, and Pa11y leaves warnings and notices out of its results unless asked for them.`,
      outcomeBasis: "Each message has a level. An error is a failure. Warnings and notices are counted as review. A notice is a reminder to check something by hand.",
      facts: htmlcs.facts,
      rules: htmlcs.rules,
    },
    {
      id: "ibm-equal-access",
      name: "IBM Equal Access",
      maker: "IBM",
      version: SOURCES.ibm.version,
      ...published(SOURCES.ibm),
      licence: SOURCES.ibm.licence,
      source: npmSource(SOURCES.ibm, "The rule objects of ace-node.js: each rule's rule sets, requirement numbers, level and reason codes"),
      definitions: { ...ibmDefinitions, from: treeUrl(SOURCES.ibm, SOURCES.ibm.definitionsFile) },
      mapping: `The requirement numbers each rule lists for the rule set ${SOURCES.ibm.policy} ("${policyName(SOURCES.ibm.policy)}"). A rule with a criterion number is counted whatever its level.`,
      defaultRun: `Every rule in the chosen rule set runs. IBM's accessibility-checker uses ${SOURCES.ibm.defaultPolicy} ("${policyName(SOURCES.ibm.defaultPolicy)}") unless configured otherwise, and that rule set rates a few rules more strictly. The dataset records its rating for those rules as defaultPolicyOutcome.`,
      outcomeBasis: `IBM has three result types and defines them itself. Violation: "${ibmDefinitions.violation}". Needs review: "${ibmDefinitions.needsReview}". Recommendation: "${ibmDefinitions.recommendation}". A rule at level VIOLATION reports Violation for a fail reason and Needs review for a potential or manual reason. A rule at level RECOMMENDATION reports Recommendation. Only Violation is counted as a failure. Needs review and Recommendation are both counted as review, and a cell that rests on recommendations alone says so. The kind of each reason code is read from the rule's code with the expression IBM's documentation generator uses.`,
      facts: ibm.facts,
      rules: ibm.rules,
    },
    {
      id: "lighthouse",
      name: "Lighthouse",
      maker: "Google",
      version: lighthouse.facts.version,
      ...published(SOURCES.lighthouse, "released on GitHub and published to npm on"),
      licence: SOURCES.lighthouse.licence,
      source: {
        kind: "source files at a pinned commit",
        repository: treeUrl(SOURCES.lighthouse),
        commit: SOURCES.lighthouse.commit,
        files: ["core/config/default-config.js", "core/gather/gatherers/accessibility.js", "core/audits/accessibility/", "report/renderer/category-renderer.js", "package.json"],
        url: rawUrl(SOURCES.lighthouse, "core/config/default-config.js"),
        read: "The accessibility category of the default config, each audit's source for its scoring mode, the gatherer for how axe-core is run, and the report renderer for what it leaves out",
      },
      mapping: `Lighthouse states no WCAG mapping. Each audit is named after an axe-core rule, so it takes that rule's criteria from axe-core ${lighthouse.facts.bundledAxe}, the version this release bundles.`,
      defaultRun: "The accessibility category of the default config, as Lighthouse's own report shows it. Audits in the group named hidden still run and their results are in the JSON output, but the report leaves them out, so they are counted as outside the default run.",
      outcomeBasis: "A binary audit fails only when axe-core reports a violation. An informative audit lists violations and needs-review results but is never scored as failed, so it is counted as review. Manual audits are prompts for the reader and have no criteria.",
      facts: lighthouse.facts,
      rules: lighthouse.rules,
    },
    {
      id: "alfa",
      name: "Siteimprove Alfa",
      maker: "Siteimprove",
      version: SOURCES.alfa.version,
      ...published(SOURCES.alfa),
      licence: SOURCES.alfa.licence,
      source: {
        ...npmSource(SOURCES.alfa, "Each rule's URI, requirements and tags in dist/sia-*/rule.js, its type in rule.d.ts, and the rule lists in rules.js, experimental.js and deprecated.js"),
        evidence: [
          {
            name: `W3C implementation report for ${alfaImplementation.name}`,
            url: rawUrl(SOURCES.act, SOURCES.act.alfaImplementation),
            alfaVersion: alfaImplementation.version,
            lastModified: alfaImplementation.lastModified,
            read: "For each rule, the outcomes Alfa gave on W3C's test cases with nobody answering its questions",
          },
          {
            name: "Alfa's own rule tests",
            url: treeUrl(SOURCES.alfa, "packages/alfa-rules/test"),
            commit: SOURCES.alfa.commit,
            read: "For each rule that can ask a question, the outcomes its tests expect with and without an oracle",
          },
        ],
      },
      mapping: "The Criterion entries in each rule's requirements.",
      defaultRun: "The stable rules exported from rules.js, evaluated with nobody answering questions. Experimental and deprecated rules are separate exports. A rule that reports nothing until a question is answered is counted as outside the default run.",
      outcomeBasis: `A rule whose type takes no questions always decides on its own. A rule whose type allows questions is classified one at a time by what it does when nobody answers. It may still fail whenever it can decide, as the contrast rules do. It may report that it cannot tell, which is something for a person to review. Or it may report nothing, because the question it needs answered comes first. W3C's implementation report for ${alfaImplementation.name}, made with Alfa ${alfaImplementation.version}, decides where it covers the rule. The rule's own tests at the pinned tag decide otherwise. The evidence is stored on each rule.`,
      facts: alfa.facts,
      rules: alfa.rules,
    },
    {
      id: "wave",
      name: "WAVE",
      maker: "WebAIM",
      version: null,
      published: null,
      licence: SOURCES.wave.licence,
      source: {
        kind: "documentation endpoint, not versioned",
        url: SOURCES.wave.url,
        page: SOURCES.wave.docsPage,
        retrievedOn: waveFetchedOn,
        sha256: sha256Hex(waveBuffer),
        read: "Each item's id, type and guidelines. Titles and descriptions are not copied.",
        help: { url: SOURCES.wave.helpUrl, readOn: waveHelpReadOn, phrasesFound: SOURCES.wave.helpPhrases },
        terms: SOURCES.wave.termsUrl,
      },
      // WAVE's terms ask for permission before WAVE data is redistributed, so its items stay out of the downloads.
      withheldFromDownloads: true,
      mapping: "The guidelines listed for each item in WebAIM's item documentation.",
      defaultRun: "WAVE has no rule configuration. Every item applies.",
      outcomeBasis: "Errors and contrast errors are failures. Every other type is counted as review, because WAVE's help says features should be verified and that the other icons mark things to look at. Alerts flag a likely problem. Features, structural elements and ARIA items show what is on the page, and a cell that rests on those alone says so.",
      facts: wave.facts,
      rules: wave.rules,
    },
    {
      id: "accessibility-build",
      name: "Accessibility.build URL Auditor",
      maker: "Accessibility.build",
      version: null,
      published: null,
      licence: "The axe-core rules are MPL-2.0. The ab- rules are this site's own.",
      source: {
        kind: "this repository",
        files: ["lib/url-audit/run.ts", "lib/url-audit/report.ts", "lib/url-audit/rules.ts", "lib/url-audit/compare.ts", "lib/url-audit/page-checks.ts", "lib/focus-order/focus-run.ts", "node_modules/axe-core"],
        axeCore: { version: installedAxe.facts.version, integrity: lock.integrity },
        read: "The tags and extra rules the auditor runs axe-core with, its own ab- rules with the criteria and outcome the code gives them, and the notes in scripts/research/wcag-automation-coverage/auditor-notes.mjs",
      },
      mapping: `axe-core ${installedAxe.facts.version} rule tags, and the wcag list of each ab- rule in lib/url-audit/rules.ts.`,
      defaultRun: `The axe-core rules and the DOM checks run on every audit. The other steps run only when enough of the time budget is left: reduced motion needs ${needs.motion} seconds, the keyboard pass ${needs.keyboard}, text spacing ${needs["text-spacing"]} and reflow ${needs.reflow}. A step that is skipped reports nothing, and the report says which steps ran.`,
      outcomeBasis: "The auditor reports an axe-core violation as a violation, except for rules axe-core tags experimental, which it reports for review. Its ab- rules state violation or review in the code. Because this is our own tool, it is read more strictly than that: a rule the code calls a violation is counted as review for a criterion when the check's own message, or WCAG, says the finding can still pass. Those rules carry the evidence.",
      facts: { ...own.facts, axeVersion: installedAxe.facts.version },
      rules: own.rules,
    },
  ],
  act: {
    name: "W3C ACT Rules",
    note: "Context, not an engine: the test rules W3C publishes, which engines can choose to implement.",
    licence: SOURCES.act.licence,
    licenceUrl: SOURCES.act.licenceUrl,
    // The notice the W3C Document License asks for on copies of, or portions of, a W3C document.
    notice: `Copyright © ${SOURCES.act.commitDate.slice(0, 4)} World Wide Web Consortium. ${SOURCES.act.licenceUrl}`,
    source: {
      kind: "source file at a pinned commit",
      repository: `https://github.com/${SOURCES.act.repo}`,
      commit: SOURCES.act.commit,
      commitDate: SOURCES.act.commitDate,
      url: rawUrl(SOURCES.act, SOURCES.act.path),
      page: SOURCES.act.page,
      read: "Each rule's status and the WCAG requirements in its accessibility_requirements. Requirements marked secondary are kept apart.",
    },
    facts: act.facts,
    rules: act.rules,
  },
  // Written by verify.mjs --write. See the header of this file.
  checks: previous.checks ?? null,
}

fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, `${JSON.stringify(dataset, null, 2)}\n`)

const mapped = (rules) => rules.filter((rule) => rule.criteria.length > 0).length
console.log(`Wrote ${path.relative(REPO_ROOT, outFile)} (extracted on ${extractedOn})`)
for (const engine of dataset.engines) {
  console.log(`  ${engine.name}${engine.version ? ` ${engine.version}` : ""}: ${engine.rules.length} records, ${mapped(engine.rules)} mapped to a criterion`)
}
console.log(`  ACT Rules: ${act.facts.approved} approved, ${act.facts.proposed} proposed, ${act.facts.deprecated} deprecated`)
console.log(`  Alfa rules that can ask a question: ${alfa.facts.canAsk} (${alfa.facts.canAskAndFailUnanswered} still fail unanswered, ${alfa.facts.canAskAndReportCannotTell} report cannot tell, ${alfa.facts.canAskAndStaySilent} stay silent, ${alfa.facts.canAskUnknown} unknown)`)
if (own.facts.unmapped.length > 0) console.log(`  URL auditor rules with no criterion in the code: ${own.facts.unmapped.join(", ")}`)
if (own.facts.adjusted.length > 0) console.log(`  URL auditor rules counted as review although the code says violation: ${own.facts.adjusted.map((entry) => `${entry.rule} (${entry.criteria.join(", ")})`).join("; ")}`)
console.log(dataset.checks ? `  Checks carried over from ${dataset.checks.ranOn}. Run verify.mjs --write to redo them.` : "  No checks recorded yet. Run verify.mjs --write.")
