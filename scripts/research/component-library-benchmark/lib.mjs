/**
 * Shared helpers for the component library benchmark: browser launch, pacing, the in-page
 * helper bundle, key presses with a log, and the outcome recorder.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "../../..");
const require_ = createRequire(import.meta.url);
export const playwright = require_("playwright");
export const PLAYWRIGHT_VERSION = require_("playwright/package.json").version;
const AXE_PATH = require_.resolve("axe-core/axe.min.js");
export const AXE_VERSION = JSON.parse(await fs.readFile(path.join(path.dirname(AXE_PATH), "package.json"), "utf8")).version;
const AXE_SRC = await fs.readFile(AXE_PATH, "utf8");
export const AXE_INJECT = `(function(){var define=undefined,module=undefined,exports=undefined;${AXE_SRC}\n;window.axe=window.axe||axe;})();`;
export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const RUNNER_VERSION = "component-library-benchmark/1.0";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * One hash over what decides a result: the runner, this library, the check modules, the targets and
 * the list of check ids with their basis. The wording of the expectations is not part of it, so the
 * prose can be edited without a rerun. Stored in every run record and checked by aggregate.mjs.
 */
export async function codeHash() {
  const { createHash } = await import("node:crypto");
  const { CHECKS } = await import("./expectations.mjs");
  const files = ["run.mjs", "lib.mjs", "targets.json", ...["accordion", "combobox", "dialog", "menu", "tabs", "tooltip"].map((n) => `checks/${n}.mjs`)];
  const h = createHash("sha256");
  for (const f of files) h.update(f).update(await fs.readFile(path.join(HERE, f)));
  h.update(CHECKS.map((c) => `${c.id}:${c.basis}`).join("|"));
  return h.digest("hex").slice(0, 16);
}

/**
 * Playwright 1.58 expects Chromium build 1208. When that build is not installed, use the newest
 * Chromium build in the Playwright cache instead. CHROMIUM_PATH overrides both.
 */
export function chromiumExecutable() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  try {
    const bundled = playwright.chromium.executablePath();
    if (bundled && existsSync(bundled)) return undefined;
  } catch {}
  const cache = path.join(os.homedir(), "Library/Caches/ms-playwright");
  if (!existsSync(cache)) return undefined;
  const builds = require_("node:fs").readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const b of builds) {
    for (const arch of ["chrome-mac-arm64", "chrome-mac", "chrome-mac-x64"]) {
      const p = path.join(cache, b, arch, "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
      if (existsSync(p)) return p;
    }
  }
  return undefined;
}

export async function launch(browserName) {
  const type = playwright[browserName];
  const opts = { headless: true };
  if (browserName === "chromium") { const exe = chromiumExecutable(); if (exe) opts.executablePath = exe; }
  return type.launch(opts);
}

/**
 * Sequential navigation key. On a Mac, Safari's Tab key skips links (and buttons, unless keyboard
 * navigation is on in the system settings), and Option+Tab reaches them. Playwright's WebKit build
 * behaves the same way: on a fixture page a plain Tab moved only between text fields. So the runner
 * sends Option+Tab in WebKit. Chromium and Firefox get a plain Tab.
 */
export function tabKey(browserName, back = false) {
  if (browserName === "webkit") return back ? "Alt+Shift+Tab" : "Alt+Tab";
  return back ? "Shift+Tab" : "Tab";
}

// One page at a time per host, with a pause between loads.
const HOST_GAP_MS = 4000;
const lastLoad = new Map();
export async function hostGate(url) {
  const host = new URL(url).hostname;
  for (;;) {
    const wait = (lastLoad.get(host) ?? 0) + HOST_GAP_MS - Date.now();
    if (wait <= 0) break;
    await sleep(wait);
  }
  lastLoad.set(host, Date.now());
}

// robots.txt, "User-agent: *" group, longest match wins. A missing or unreadable file allows.
const robotsCache = new Map();
export async function robotsAllowed(url) {
  const u = new URL(url);
  let rules = robotsCache.get(u.origin);
  if (!rules) {
    rules = { allow: [], disallow: [] };
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 10000);
      const res = await fetch(u.origin + "/robots.txt", { signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 (research script; component documentation keyboard study)" } });
      clearTimeout(t);
      if (res.ok && /text\/plain/i.test(res.headers.get("content-type") || "")) {
        let inStar = false, sawRule = false;
        for (const raw of (await res.text()).slice(0, 200000).split(/\r?\n/)) {
          const m = raw.replace(/#.*/, "").trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
          if (!m) continue;
          const key = m[1].toLowerCase(), v = m[2].trim();
          if (key === "user-agent") { if (sawRule) { inStar = false; sawRule = false; } if (v === "*") inStar = true; }
          else if (key === "allow" || key === "disallow") { sawRule = true; if (inStar && v) rules[key].push(v); }
        }
      }
    } catch {}
    robotsCache.set(u.origin, rules);
  }
  const p = u.pathname + u.search;
  const match = (rule) => new RegExp("^" + rule.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")).test(p);
  const best = (list) => Math.max(-1, ...list.filter(match).map((x) => x.length));
  return best(rules.disallow) <= best(rules.allow);
}

/** Functions the checks call inside the page. Read-only: nothing in the page is changed. */
export const PAGE_HELPERS = `(() => {
  if (window.__clb) return;
  const deepActive = () => { let el = document.activeElement; while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement; return el; };
  const visible = (el) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none") return false;
    if (typeof el.checkVisibility === "function") return el.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true });
    return true;
  };
  const opacity = (el) => { let o = 1; for (let n = el, i = 0; n && n.nodeType === 1 && i < 4; n = n.parentElement, i++) o *= parseFloat(getComputedStyle(n).opacity || "1"); return o; };
  const shown = (el) => visible(el) && opacity(el) > 0.05;
  const IMPLICIT = { BUTTON: "button", SUMMARY: "button", DIALOG: "dialog", NAV: "navigation", MAIN: "main", H1: "heading", H2: "heading", H3: "heading", H4: "heading", H5: "heading", H6: "heading", SELECT: "combobox", TEXTAREA: "textbox", UL: "list", OL: "list", LI: "listitem" };
  const role = (el) => {
    if (!el || el.nodeType !== 1) return "";
    const r = (el.getAttribute("role") || "").trim().split(/\\s+/)[0];
    if (r) return r;
    if (el.tagName === "A" && el.hasAttribute("href")) return "link";
    if (el.tagName === "INPUT") { const t = (el.getAttribute("type") || "text").toLowerCase(); if (t === "checkbox" || t === "radio") return t; if (t === "button" || t === "submit" || t === "reset") return "button"; return el.hasAttribute("list") ? "combobox" : "textbox"; }
    return IMPLICIT[el.tagName] || "";
  };
  const text = (el) => (el ? (el.innerText ?? el.textContent ?? "") : "").replace(/\\s+/g, " ").trim();
  const byIds = (ids) => (ids || "").trim().split(/\\s+/).filter(Boolean).map((id) => document.getElementById(id));
  const name = (el) => {
    if (!el || el.nodeType !== 1) return "";
    const lb = byIds(el.getAttribute("aria-labelledby")).filter(Boolean).map((n) => text(n) || n.getAttribute("aria-label") || "").join(" ").trim();
    if (lb) return lb;
    const al = (el.getAttribute("aria-label") || "").trim();
    if (al) return al;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      const lab = (el.labels && el.labels[0]) || el.closest("label");
      if (lab) return text(lab);
      return (el.getAttribute("title") || el.getAttribute("placeholder") || "").trim();
    }
    return text(el) || (el.getAttribute("title") || "").trim();
  };
  const desc = (el) => {
    if (!el) return "nothing";
    if (el === document.body) return "<body>";
    if (el === document.documentElement) return "<html>";
    const r = role(el);
    const n = name(el).slice(0, 48);
    return "<" + el.tagName.toLowerCase() + (r ? " role=" + r : "") + (n ? ' "' + n + '"' : "") + ">";
  };
  const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [tabindex], [contenteditable=""], [contenteditable="true"]';
  const tabbables = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled && el.getAttribute("tabindex") !== "-1" && !el.closest("[inert]") && visible(el));
  let marked = new WeakSet();
  let existing = new WeakSet();
  const all = (sel) => { try { return [...document.querySelectorAll(sel)]; } catch { return []; } };
  // A popup that lacks the expected role cannot be found by that role. These two helpers find it
  // another way, so that a missing role is reported as a failed role check and not as "could not test":
  // the element the trigger names with aria-controls, or else new content that appeared after the key press.
  const markAll = () => { existing = new WeakSet(document.querySelectorAll("body *")); return true; };
  const newPopup = (trigger, minW, minH) => {
    const id = trigger && (trigger.getAttribute("aria-controls") || "").trim().split(/\s+/)[0];
    const named = id ? document.getElementById(id) : null;
    if (named && shown(named)) return named;
    const roots = [...document.querySelectorAll("body *")].filter((el) => !existing.has(el) && el.parentElement && existing.has(el.parentElement) && shown(el) && text(el).length > 0);
    const big = roots.filter((el) => { const r = el.getBoundingClientRect(); return r.width >= minW && r.height >= minH; });
    const a = deepActive();
    return big.find((el) => a && el.contains(a)) || big.sort((x, y) => y.getBoundingClientRect().width * y.getBoundingClientRect().height - x.getBoundingClientRect().width * x.getBoundingClientRect().height)[0] || null;
  };
  const api = {
    deepActive, visible, shown, role, text, name, desc, byIds, tabbables, markAll, newPopup,
    active: () => desc(deepActive()),
    snapshot: (sel) => { marked = new WeakSet(all(sel).filter(shown)); return true; },
    fresh: (sel) => all(sel).filter((el) => shown(el) && !marked.has(el)).pop() || null,
    anyShown: (sel) => all(sel).filter(shown).pop() || null,
    attrs: (el, names) => Object.fromEntries(names.map((n) => [n, el.getAttribute(n)])),
    html: (el, max) => (el ? el.outerHTML.slice(0, max || 20000) : null),
  };
  Object.defineProperty(window, "__clb", { value: api, configurable: true, enumerable: false });
})()`;

/** Wait for an element matching sel to be shown that was not shown at the last snapshot. */
export async function waitFresh(page, sel, timeout = 3000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const h = await page.evaluateHandle((s) => window.__clb.fresh(s), sel);
    const el = h.asElement();
    if (el) return el;
    await h.dispose();
    if (Date.now() > deadline) return null;
    await sleep(100);
  }
}
/** The popup found without relying on its role (see newPopup in the page helpers). */
export async function findUnroledPopup(page, trigger, minW = 150, minH = 60) {
  const h = await page.evaluateHandle(([t, w, hgt]) => window.__clb.newPopup(t, w, hgt), [trigger, minW, minH]);
  const el = h.asElement();
  if (!el) await h.dispose();
  return el;
}
export async function anyShown(page, sel) {
  const h = await page.evaluateHandle((s) => window.__clb.anyShown(s), sel);
  const el = h.asElement();
  if (!el) await h.dispose();
  return el;
}
export async function isShown(el) {
  if (!el) return false;
  return el.evaluate((e) => window.__clb.shown(e)).catch(() => false);
}
export async function waitHidden(el, timeout = 3000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    if (!(await isShown(el))) return true;
    if (Date.now() > deadline) return false;
    await sleep(100);
  }
}
/** Poll until the focused element is the same on two reads 120 ms apart. Returns its description. */
export async function settle(page, max = 1500) {
  const deadline = Date.now() + max;
  let prev = await page.evaluate(() => window.__clb.active());
  for (;;) {
    await sleep(120);
    const cur = await page.evaluate(() => window.__clb.active());
    if (cur === prev || Date.now() > deadline) return cur;
    prev = cur;
  }
}

/** One run's context: real key presses, logged with the element that had focus afterwards. */
export function makeCtx(page, browserName, target) {
  const keys = [];
  const checks = {};
  const ctx = {
    page, B: browserName, t: target, keys, checks, facts: {},
    async press(key, wait = 220) {
      await page.keyboard.press(key);
      await sleep(wait);
      const focus = await page.evaluate(() => window.__clb.active()).catch(() => "unknown");
      keys.push({ key, focus });
      return focus;
    },
    tab(back = false, wait = 260) { return ctx.press(tabKey(browserName, back), wait); },
    note(text) { keys.push({ note: text }); },
    pass(id, observation = "") { checks[id] = { outcome: "pass", observation }; },
    fail(id, observation) { checks[id] = { outcome: "fail", observation }; },
    cnt(id, observation) { checks[id] = { outcome: "could not test", observation }; },
    na(id, observation) { checks[id] = { outcome: "not applicable", observation }; },
    set(id, ok, observation) { checks[id] = ok ? { outcome: "pass", observation: "" } : { outcome: "fail", observation }; },
  };
  return ctx;
}

export async function focusEl(page, el) {
  await el.evaluate((e) => e.focus());
  await sleep(150);
  return el.evaluate((e) => window.__clb.deepActive() === e);
}

export const yn = (b) => (b ? "yes" : "no");
