/**
 * aggregate.mjs: turns the raw runs into lib/data/component-library-accessibility-2026.json.
 *
 *   node scripts/research/component-library-benchmark/aggregate.mjs [--runs=<dir>] [--label=main] [--out=<file>] [--allow-unreviewed]
 *
 * Rules:
 *   - A check that passed in the main run is a pass.
 *   - Anything else must have three confirmation runs (run.mjs --confirm-from=<label>). If the four
 *     results are not the same, the published outcome is "inconsistent", never "fail".
 *   - A result that was the same four times is still only a lead. It is published as "fail" only
 *     when adjudications.json records that the evidence was read and the behaviour belongs to the
 *     demo's code. The same file records documented deviations (with the link), documentation page
 *     artefacts and runner limits (published as "could not test").
 *   - A documented default counts as a "documented deviation" only for an APG check. A WCAG-tagged
 *     check that is not met stays a fail, with the documentation linked (see study-meta.json).
 *   - The script stops if a non-pass result has no adjudication, or if any run record was produced by
 *     code other than the files now in this folder (code hash), unless --allow-unreviewed is given.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { ROOT, HERE, PLAYWRIGHT_VERSION, AXE_VERSION, RUNNER_VERSION, AXE_TAGS, codeHash } from "./lib.mjs";
import { CHECKS, PATTERNS, NOT_TESTED_OPTIONAL } from "./expectations.mjs";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d ?? ""}`).split("=").slice(1).join("=");
const RUNS = path.resolve(arg("runs", path.join(ROOT, "research-data/component-library-benchmark/runs")));
const LABEL = arg("label", "main");
const OUT = path.resolve(arg("out", path.join(ROOT, "lib/data/component-library-accessibility-2026.json")));
const ALLOW = process.argv.includes("--allow-unreviewed");
const BROWSERS = ["chromium", "firefox", "webkit"];

const config = JSON.parse(await fs.readFile(path.join(HERE, "targets.json"), "utf8"));
const adjud = JSON.parse(await fs.readFile(path.join(HERE, "adjudications.json"), "utf8"));
for (const [k, v] of Object.entries(adjud)) if (!k.startsWith("_") && !v.decision) throw new Error(`adjudication without a decision: ${k}`);
const meta = JSON.parse(await fs.readFile(path.join(HERE, "study-meta.json"), "utf8"));
const libName = (id) => config.libraries.find((l) => l.id === id)?.name ?? id;
const read = async (label, t, b) => { const f = path.join(RUNS, label, `${t.library}-${t.pattern}-${b}.json`); return existsSync(f) ? JSON.parse(await fs.readFile(f, "utf8")) : null; };

// Every record must come from the code that is in this folder now.
const CODE_HASH = await codeHash();
const staleCode = new Set();
// The browser builds this Playwright version installs, read from its own manifest.
const pwCore = path.dirname(createRequire(import.meta.url).resolve("playwright-core"));
const bundled = Object.fromEntries(JSON.parse(await fs.readFile(path.join(pwCore, "browsers.json"), "utf8")).browsers.filter((b) => ["chromium", "firefox", "webkit"].includes(b.name)).map((b) => [b.name, b.browserVersion]));
const reloaded = [];
const unreviewed = [];
const browsersSeen = {};
const targets = [];
let firstStart = null, lastEnd = "", confirmationRuns = 0, discardedLoads = 0;
for (const t of config.targets) {
  const base = { library: t.library, pattern: t.pattern };
  if (t.status) { targets.push({ ...base, status: t.status, ...(t.component ? { component: t.component, url: t.url } : {}), note: t.note }); continue; }
  const row = { ...base, status: "tested", component: t.component, url: t.url, ...(t.testUrl ? { testedDocument: t.testUrl } : {}), demo: t.scopeNote, ...(t.choice ? { choice: t.choice } : {}), selectors: { scope: t.scope ?? `parent of ${t.trigger}`, trigger: t.trigger ?? null, ...(t.popup ? { popup: t.popup } : {}) }, testedAt: {}, results: {}, notes: t.startNote ? [t.startNote] : [], axe: { violations: [], colourContrast: [] } };
  const axeSeen = new Map();
  for (const b of BROWSERS) {
    const main = await read(LABEL, t, b);
    if (!main) throw new Error(`missing main run: ${t.library}/${t.pattern}/${b}`);
    browsersSeen[b] = { version: main.browserVersion, userAgent: main.userAgent ?? browsersSeen[b]?.userAgent ?? null };
    row.testedAt[b] = main.startedAt;
    if (!firstStart || main.startedAt < firstStart) firstStart = main.startedAt;
    if (main.finishedAt && main.finishedAt > lastEnd) lastEnd = main.finishedAt;
    const confirms = (await Promise.all([1, 2, 3].map((n) => read(`${LABEL}-confirm${n}`, t, b)))).filter(Boolean);
    for (const r of [main, ...confirms]) {
      if (r.codeHash !== CODE_HASH) staleCode.add(`${r.label}/${t.library}-${t.pattern}-${b}`);
      if ((r.loadAttempts ?? 1) > 1) { discardedLoads += r.loadAttempts - 1; reloaded.push(`${libName(t.library)} ${t.component} in ${meta.browsers[b].name} (${r.label === LABEL ? "main pass" : "confirmation run"}, ${r.loadAttempts - 1} discarded)`); }
    }
    for (const r of confirms) { confirmationRuns++; if (r.finishedAt && r.finishedAt > lastEnd) lastEnd = r.finishedAt; }
    if (t.startsOpen && main.facts?.initiallyOpen === false) row.notes.push(`In ${meta.browsers[b].name} the example was already closed at load.`);
    const HOVER = "The tooltip's role and the trigger's reference to it were read while the tooltip was shown by mouse hover, because it did not appear on keyboard focus.";
    if (main.facts?.readOnHover && !row.notes.includes(HOVER)) row.notes.push(HOVER);
    if (main.facts?.activation && !row.activation) row.activation = main.facts.activation;
    for (const c of CHECKS.filter((c) => c.pattern === t.pattern)) {
      const m = main.checks?.[c.id] ?? { outcome: "could not test", observation: main.error ? `The run stopped: ${main.error}` : "The run did not produce a result for this check." };
      let out = { outcome: m.outcome, ...(m.outcome !== "pass" && m.observation ? { observation: m.observation } : {}) };
      if (m.outcome !== "pass" && m.outcome !== "not applicable") {
        const all = [m, ...confirms.map((r) => r.checks?.[c.id] ?? { outcome: "could not test" })];
        const kinds = all.map((x) => x.outcome);
        const key = `${t.library}/${t.pattern}/${c.id}`;
        const a = adjud[`${key}/${b}`] ?? adjud[key];
        if (confirms.length < 3) { unreviewed.push(`${key}/${b}: only ${confirms.length} confirmation runs`); out = { outcome: "unreviewed", observation: m.observation }; }
        else if (new Set(kinds).size > 1) {
          out = { outcome: "inconsistent", observation: `The four runs gave: ${kinds.join(", ")}. ${all.find((x) => x.outcome !== "pass")?.observation ?? ""}`.trim() };
        } else if (!a) { unreviewed.push(`${key}/${b}: ${m.outcome} x${kinds.length}: ${m.observation}`); out = { outcome: "unreviewed", observation: m.observation }; }
        else if (a.decision === "fail") out = { outcome: "fail", observation: a.observation ?? m.observation, ...(a.link ? { link: a.link } : {}), runs: kinds.length };
        else if (a.decision === "documented deviation" && c.basis !== "APG") throw new Error(`${key}: "documented deviation" is only for APG checks; a WCAG-tagged check that is not met is a fail with the documentation linked`);
        else if (a.decision === "documented deviation") out = { outcome: "documented deviation", observation: a.observation ?? m.observation, link: a.link, runs: kinds.length };
        else if (a.decision === "could not test") out = { outcome: "could not test", observation: a.observation ?? m.observation };
        else if (a.decision === "not applicable") out = { outcome: "not applicable", observation: a.observation ?? m.observation };
        else throw new Error(`unknown decision for ${key}: ${a.decision}`);
      }
      (row.results[c.id] ??= {})[b] = out;
    }
    for (const v of main.axe?.violations ?? []) {
      const k = `${v.id}|${v.where}`;
      const cur = axeSeen.get(k) ?? { rule: v.id, impact: v.impact, wcag: v.wcag, where: v.where, elements: v.nodes, example: v.first.html, browsers: [] };
      cur.browsers.push(b);
      cur.elements = Math.max(cur.elements, v.nodes);
      axeSeen.set(k, cur);
    }
    if (main.axe?.error) row.axe.error = { ...(row.axe.error ?? {}), [b]: main.axe.error };
  }
  for (const v of axeSeen.values()) {
    const note = meta.axeNotes?.[`${t.library}/${t.pattern}/${v.rule}`];
    if (note) v.note = note;
    (v.rule === "color-contrast" ? row.axe.colourContrast : row.axe.violations).push(v);
  }
  if (!row.notes.length) delete row.notes;
  targets.push(row);
}
if (staleCode.size && !ALLOW) {
  console.error(`${staleCode.size} run records were produced by different code than the files in this folder (hash ${CODE_HASH}). Rerun them:\n` + [...staleCode].slice(0, 12).join("\n"));
  process.exit(1);
}
if (unreviewed.length && !ALLOW) {
  console.error(`${unreviewed.length} results are not a pass and have no adjudication or too few confirmation runs:\n` + unreviewed.join("\n"));
  process.exit(1);
}

const data = {
  id: "component-library-accessibility-2026",
  title: `Keyboard and ARIA checks on the documentation demos of ${config.libraries.length} React component libraries`,
  measuredOn: firstStart.slice(0, 10),
  testedBetween: { from: firstStart, to: lastEnd, timezone: "UTC" },
  runs: { main: targets.filter((t) => t.status === "tested").length * BROWSERS.length, confirmation: confirmationRuns, discardedLoads, discardedLoadsNote: discardedLoads ? `Discarded and repeated: ${reloaded.join("; ")}.` : "No load was discarded in this run." },
  tools: {
    runner: RUNNER_VERSION, codeHash: CODE_HASH, playwright: PLAYWRIGHT_VERSION, axeCore: AXE_VERSION, axeTags: AXE_TAGS, node: process.version,
    browsers: BROWSERS.map((b) => ({ id: b, ...meta.browsers[b], version: browsersSeen[b]?.version, playwrightBundledVersion: bundled[b], sameAsPlaywrightBundle: browsersSeen[b]?.version === bundled[b], userAgent: browsersSeen[b]?.userAgent })),
    viewport: "1280 by 900 CSS pixels", operatingSystem: meta.operatingSystem,
  },
  basis: meta.basis,
  outcomes: meta.outcomes,
  preparation: meta.preparation,
  patterns: PATTERNS,
  checks: CHECKS,
  optionalKeysNotTested: NOT_TESTED_OPTIONAL,
  libraries: config.libraries.map((l) => ({ ...l, ...meta.libraries[l.id] })),
  targets,
  limitations: meta.limitations,
  sources: meta.sources,
  corrections: [],
};
await fs.writeFile(OUT, JSON.stringify(data, null, 2) + "\n");
const flat = targets.filter((t) => t.status === "tested").flatMap((t) => Object.values(t.results).flatMap((r) => Object.values(r).map((x) => x.outcome)));
const tally = {}; for (const o of flat) tally[o] = (tally[o] ?? 0) + 1;
console.log(`wrote ${path.relative(ROOT, OUT)}: ${targets.filter((t) => t.status === "tested").length} targets tested, ${flat.length} results`, tally, unreviewed.length ? `(${unreviewed.length} UNREVIEWED)` : "");
