/**
 * run.mjs: keyboard and semantics checks on the first documentation demo of six widgets in
 * eight React component libraries, in Chromium, Firefox and WebKit.
 * Behind /research/component-library-accessibility-2027.
 *
 *   node scripts/research/component-library-benchmark/run.mjs --label=main
 *   node scripts/research/component-library-benchmark/run.mjs --confirm-from=main     (three more runs of every result that was not a pass)
 *   node scripts/research/component-library-benchmark/aggregate.mjs                   (writes lib/data/component-library-accessibility-2027.json)
 *
 * Options: --browsers=chromium,firefox,webkit  --only=mui,radix/dialog,ark-ui/menu/webkit
 *          --out=<dir> (default research-data/component-library-benchmark)  --evidence=<dir> (default <out>/evidence)
 *
 * What a run does for each target in targets.json and each browser:
 *   - loads the documentation page (one page at a time per site, at least 4 s between loads on a
 *     site, robots.txt "User-agent: *" rules honoured, each engine's own user agent, no stealth)
 *   - declines the cookie banner where targets.json names its button (a scripted click)
 *   - finds the demo (scope and trigger selectors), scrolls it into view
 *   - runs the pattern's check module from checks/. Every key that a check is about is a real key
 *     press. The starting point is set with element.focus() on the trigger, input, tab or header
 *     (for the tooltip a real Shift+Tab and Tab follow, so focus arrives by keyboard). State is read
 *     from the DOM (roles, ARIA attributes, document.activeElement, inert)
 *   - a mouse click or hover is used only to tell a demo that is not interactive from one that does
 *     not answer the keyboard, and to read a tooltip that does not appear on focus
 *   - runs axe-core (WCAG A and AA tags) on the demo container and its open popup only
 *   - saves the result, the key log, the popup HTML, an ARIA snapshot and a screenshot
 *   - if the demo answered neither the keyboard nor a mouse click, discards the load and tries again
 *     (up to three loads), because a page that is not interactive yet says nothing about the component
 *
 * In WebKit the runner sends Option+Tab where it sends Tab elsewhere (see tabKey in lib.mjs).
 * A result that is not a pass is a lead, not a finding: rerun it with --confirm-from and read the
 * evidence before recording it in adjudications.json.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { ROOT, HERE, launch, sleep, hostGate, robotsAllowed, codeHash, PAGE_HELPERS, AXE_INJECT, AXE_TAGS, AXE_VERSION, PLAYWRIGHT_VERSION, RUNNER_VERSION, makeCtx } from "./lib.mjs";
import { CHECKS } from "./expectations.mjs";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d ?? ""}`).split("=").slice(1).join("=");
const OUT = path.resolve(arg("out", path.join(ROOT, "research-data/component-library-benchmark")));
const EVIDENCE = path.resolve(arg("evidence", path.join(OUT, "evidence")));
const BROWSERS = arg("browsers", "chromium,firefox,webkit").split(",").filter(Boolean);
const ONLY = arg("only") ? arg("only").split(",") : null;
const CONFIRM_FROM = arg("confirm-from");
const LABEL = arg("label", "main");

const MODULES = {
  dialog: await import("./checks/dialog.mjs"), menu: await import("./checks/menu.mjs"), combobox: await import("./checks/combobox.mjs"),
  tabs: await import("./checks/tabs.mjs"), accordion: await import("./checks/accordion.mjs"), tooltip: await import("./checks/tooltip.mjs"),
};
// Tabs and accordion get the whole demo: their modules find the tab list and the headers themselves.
const DEFAULT_TRIGGER = { dialog: "button", menu: "button", tooltip: "button", combobox: "input", tabs: null, accordion: null };
const config = JSON.parse(await fs.readFile(path.join(HERE, "targets.json"), "utf8"));
const targets = config.targets.filter((t) => !t.status);
const CODE_HASH = await codeHash();
const printed = new Set();
const keyOf = (t, b) => `${t.library}/${t.pattern}/${b}`;
const wanted = (t, b, list) => !list || list.some((o) => { const [l, p, br] = o.split("/"); return l === t.library && (!p || p === t.pattern) && (!br || br === b); });

async function runAxe(page, nodes) {
  try {
    await page.evaluate(AXE_INJECT);
    const out = [];
    for (const [where, node] of nodes) {
      if (!node) continue;
      const res = await Promise.race([
        node.evaluate(async (el, tags) => {
          const r = await window.axe.run(el, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"], iframes: false });
          return r.violations.map((v) => ({ id: v.id, impact: v.impact, wcag: v.tags.filter((t) => /^wcag\d{3,}/.test(t)), nodes: v.nodes.length, first: { target: String(v.nodes[0]?.target?.[0] ?? "").slice(0, 160), html: String(v.nodes[0]?.html ?? "").slice(0, 240), summary: String(v.nodes[0]?.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 240) } }));
        }, AXE_TAGS),
        sleep(45000).then(() => { throw new Error("axe timeout"); }),
      ]);
      for (const v of res) out.push({ where, ...v });
    }
    return { version: AXE_VERSION, violations: out };
  } catch (e) {
    return { version: AXE_VERSION, error: String(e.message).split("\n")[0].slice(0, 160) };
  }
}

async function runTarget(browser, browserName, t, label) {
  const loadUrl = t.testUrl || t.url;
  const rec = { library: t.library, pattern: t.pattern, browser: browserName, browserVersion: browser.version(), label, url: t.url, testUrl: loadUrl, runner: RUNNER_VERSION, codeHash: CODE_HASH, startedAt: new Date().toISOString(), status: "ok" };
  const dir = path.join(EVIDENCE, label, `${t.library}-${t.pattern}-${browserName}`);
  if (!(await robotsAllowed(loadUrl))) { rec.status = "robots-disallowed"; return rec; }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
  const page = await context.newPage();
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  try {
    await hostGate(loadUrl);
    const resp = await page.goto(loadUrl, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
    await sleep(2500);
    rec.httpStatus = resp?.status() ?? null;
    rec.finalUrl = page.url();
    rec.userAgent = await page.evaluate(() => navigator.userAgent);
    await page.evaluate(PAGE_HELPERS);
    if (rec.httpStatus && rec.httpStatus >= 400) { rec.status = "http-error"; return rec; }
    if (t.consentButton) {
      rec.consent = await page.evaluate((label) => { const b = [...document.querySelectorAll("button")].find((x) => (x.innerText || "").trim().toLowerCase() === label.toLowerCase() && window.__clb.visible(x)); if (!b) return null; b.click(); return (b.innerText || "").trim(); }, t.consentButton);
      if (rec.consent) await sleep(700);
    }
    let scope = null, trigger = null;
    if (t.scopeFromTrigger != null) {
      trigger = await page.waitForSelector(t.trigger, { state: "attached", timeout: 12000 }).catch(() => null);
      if (trigger) scope = (await trigger.evaluateHandle((e, n) => { let s = e; for (let i = 0; i < n && s.parentElement; i++) s = s.parentElement; return s; }, t.scopeFromTrigger)).asElement();
    } else {
      scope = await page.waitForSelector(t.scope, { state: "attached", timeout: 12000 }).catch(() => null);
      const sel = t.trigger ?? DEFAULT_TRIGGER[t.pattern];
      trigger = scope && sel ? await scope.$(sel) : scope;
    }
    if (!scope || !trigger) { rec.status = "selector-not-found"; rec.error = !scope ? `scope not found: ${t.scope ?? t.trigger}` : `trigger not found in scope: ${t.trigger ?? DEFAULT_TRIGGER[t.pattern]}`; return rec; }
    await scope.evaluate((e) => e.scrollIntoView({ block: "center", inline: "nearest" }));
    await sleep(1000);
    rec.target = await trigger.evaluate((e, s) => ({ trigger: window.__clb.desc(e), scopeTag: s.tagName.toLowerCase(), scopeText: window.__clb.text(s).slice(0, 100) }), scope);
    await fs.mkdir(dir, { recursive: true });
    const ctx = makeCtx(page, browserName, t);
    let opened = false;
    ctx.onOpen = async (popup) => {
      opened = true;
      await page.screenshot({ path: path.join(dir, "open.png") }).catch(() => {});
      const snap = [];
      const popSel = MODULES[t.pattern].POPUP;
      for (const [name, loc] of [["demo", t.scope ? page.locator(t.scope).first() : null], ["popup", popSel ? page.locator(`${popSel} >> visible=true`).last() : null]]) {
        if (!loc) continue;
        const s = await loc.ariaSnapshot({ timeout: 3000 }).catch(() => null);
        if (s) snap.push(`# ${name}\n${s}`);
      }
      if (snap.length) await fs.writeFile(path.join(dir, "aria-open.txt"), snap.join("\n\n"));
      rec.axe = await runAxe(page, [["demo", scope], ["popup", popup]]);
    };
    const subject = t.pattern === "accordion" || t.pattern === "tabs" ? scope : trigger;
    await Promise.race([MODULES[t.pattern].run(ctx, subject), sleep(90000).then(() => { throw new Error("check module timeout (90 s)"); })]);
    if (!opened) {
      await page.screenshot({ path: path.join(dir, "end.png") }).catch(() => {});
      if (t.scope) { const s = await page.locator(t.scope).first().ariaSnapshot({ timeout: 3000 }).catch(() => null); if (s) await fs.writeFile(path.join(dir, "aria-end.txt"), s); }
      rec.axe = await runAxe(page, [["demo", scope]]);
    }
    for (const c of CHECKS.filter((c) => c.pattern === t.pattern)) if (!ctx.checks[c.id]) ctx.checks[c.id] = { outcome: "could not test", observation: "The runner did not reach this check." };
    rec.checks = ctx.checks;
    const { popupHtml, ...facts } = ctx.facts;
    rec.facts = facts;
    rec.keys = ctx.keys;
    if (popupHtml) await fs.writeFile(path.join(dir, "popup.html"), popupHtml);
    await fs.writeFile(path.join(dir, "demo.html"), await scope.evaluate((e) => e.outerHTML.slice(0, 40000)));
  } catch (e) {
    rec.status = "runner-error";
    rec.error = String(e.message).split("\n")[0].slice(0, 240);
    await page.screenshot({ path: path.join(dir, "error.png") }).catch(() => {});
  } finally {
    rec.finishedAt = new Date().toISOString();
    await context.close().catch(() => {});
  }
  return rec;
}

async function save(rec) {
  const dir = path.join(OUT, "runs", rec.label);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${rec.library}-${rec.pattern}-${rec.browser}.json`), JSON.stringify(rec, null, 1));
  const nonPass = Object.entries(rec.checks ?? {}).filter(([, c]) => c.outcome !== "pass" && c.outcome !== "not applicable");
  const dirEv = path.join(EVIDENCE, rec.label, `${rec.library}-${rec.pattern}-${rec.browser}`);
  await fs.mkdir(dirEv, { recursive: true });
  await fs.writeFile(path.join(dirEv, "result.json"), JSON.stringify({ checks: rec.checks, keys: rec.keys, facts: rec.facts, status: rec.status, error: rec.error }, null, 1));
  console.error(`[${rec.label}] ${rec.browser} ${rec.library}/${rec.pattern}: ${rec.status}${rec.error ? " " + rec.error : ""} | ${Object.keys(rec.checks ?? {}).length - nonPass.length} pass${nonPass.length ? " | NOT PASS: " + nonPass.map(([id, c]) => `${id.split(".")[1]}=${c.outcome === "fail" ? "FAIL" : "cnt"}`).join(" ") : ""}${rec.axe?.violations?.length ? " | axe: " + rec.axe.violations.map((v) => v.id).join(",") : ""}${rec.axe?.error ? " | axe error" : ""}`);
}

async function runAll(label, list) {
  for (const browserName of BROWSERS) {
    const todo = targets.filter((t) => wanted(t, browserName, ONLY) && (!list || list.has(keyOf(t, browserName))));
    if (!todo.length) continue;
    const bySite = new Map();
    for (const t of todo) { const h = new URL(t.testUrl || t.url).hostname; bySite.set(h, [...(bySite.get(h) ?? []), t]); }
    // One browser process per site, so no two pages ever share a browser and compete for focus.
    await Promise.all([...bySite.values()].map(async (siteTargets) => {
      const browser = await launch(browserName);
      if (!printed.has(browserName)) { printed.add(browserName); console.error(`${browserName} ${browser.version()}`); }
      for (const t of siteTargets) {
        let rec;
        // A load on which the demo answers neither the keyboard nor a mouse click (or shows no tooltip
        // on hover) is not a test of the component: the page was not interactive. Such a load is
        // discarded and the page is loaded again, up to two more times. The count is kept in the record.
        for (let attempt = 1; attempt <= 3; attempt++) {
          try { rec = await Promise.race([runTarget(browser, browserName, t, label), sleep(170000).then(() => { throw new Error("target timeout (170 s)"); })]); }
          catch (e) { rec = { library: t.library, pattern: t.pattern, browser: browserName, browserVersion: browser.version(), label, url: t.url, status: "runner-error", error: String(e.message).slice(0, 200), startedAt: new Date().toISOString() }; }
          rec.loadAttempts = attempt;
          const unresponsive = rec.facts?.openedWithClick === false || rec.facts?.shownOnHover === false;
          if (!unresponsive) break;
          console.error(`[${label}] ${browserName} ${t.library}/${t.pattern}: demo did not respond to keyboard or mouse on load ${attempt}`);
        }
        await save(rec);
      }
      await browser.close().catch(() => {});
    }));
  }
}

console.error(`runner ${RUNNER_VERSION} (code ${CODE_HASH}), playwright ${PLAYWRIGHT_VERSION}, axe-core ${AXE_VERSION}, ${targets.length} targets, browsers ${BROWSERS.join(", ")}`);
if (CONFIRM_FROM) {
  const dir = path.join(OUT, "runs", CONFIRM_FROM);
  const list = new Set();
  for (const f of await fs.readdir(dir)) {
    const rec = JSON.parse(await fs.readFile(path.join(dir, f), "utf8"));
    const bad = rec.status !== "ok" || Object.values(rec.checks ?? {}).some((c) => c.outcome !== "pass" && c.outcome !== "not applicable");
    if (bad) list.add(`${rec.library}/${rec.pattern}/${rec.browser}`);
  }
  console.error(`${list.size} target and browser pairs to confirm`);
  for (const n of [1, 2, 3]) await runAll(`${CONFIRM_FROM}-confirm${n}`, list);
} else {
  await runAll(LABEL, null);
}
