/**
 * scan.mjs: automated accessibility checks on a list of public pages per organisation.
 * Used by the SEBI study and the WCAG 2.2 EU retail study.
 *
 *   node scripts/research/site-scan/scan.mjs --in=<entities.json> --out=<results.jsonl> [--concurrency=3] [--limit=N] [--retry-failed]
 *
 * Input: JSON array of { id, name, pages: [{ role, url }] }. The first page is the home page.
 * Output: one JSON line per organisation (resumable: ids already in the output are skipped).
 *
 * Per page:
 *   - render-validity gate and bot-wall detection (bot walls are recorded, never worked around)
 *   - axe-core with the WCAG 2.0, 2.1 and 2.2 A/AA tags
 *   - keyboard pass: Tab through up to 60 stops; for each focused element, record whether it is
 *     entirely covered by other author content (WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum)),
 *     separating cookie/consent banners from other sticky content, and whether any focus indicator
 *     change is visible (a coarse signal for 2.4.7)
 *   - login pages: whether pasting into the password or username field is blocked (3.3.8), and
 *     which CAPTCHA services are present (recorded only; image CAPTCHAs are allowed at AA)
 *   - overlay widgets (network, DOM and globals), accessibility statement links
 *
 * Etiquette: public pages only, plain desktop Chrome user agent, no stealth, no CAPTCHA solving,
 * no form submission, no consent clicks. robots.txt "User-agent: *" rules are honoured.
 * At least 4 s between page loads on one network and 3 s on one domain, across workers.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import puppeteer from "puppeteer";
import { readJsonl, sleep, netGate } from "../title-ii/common.mjs";

const require_ = createRequire(import.meta.url);
const AXE_PATH = require_.resolve("axe-core/axe.min.js");
const AXE_SRC = await fs.readFile(AXE_PATH, "utf8");
const AXE_PKG = JSON.parse(await fs.readFile(path.join(path.dirname(AXE_PATH), "package.json"), "utf8")).version;
const AXE_INJECT = `(function(){var define=undefined,module=undefined,exports=undefined;${AXE_SRC}\n;window.axe=window.axe||axe;})();`;
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SCANNER_VERSION = "site-scan/1.0";
const NAV_TIMEOUT = 40000;
const SETTLE_MS = 3000;
const PAGE_GAP_MS = 1500;
const DOMAIN_GAP_MS = 3000;
const NET_GAP_MS = 4000;
const MAX_TABS = 60;

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d ?? ""}`).split("=").slice(1).join("=");
const flag = (k) => process.argv.includes(`--${k}`);
const IN = arg("in");
const OUT = arg("out");
const CONCURRENCY = Number(arg("concurrency", 3));
const LIMIT = Number(arg("limit", 0));
// --shots=<dir>: save a screenshot at the first fully covered focus stop per page (verification runs).
const SHOTS = arg("shots");
if (!IN || !OUT) throw new Error("--in and --out are required");
if (arg("shots")) await fs.mkdir(arg("shots"), { recursive: true });

const BOTWALL_TITLE = /just a moment|attention required|access denied|pardon our interruption|are you a robot|security check|captcha|forbidden|blocked|incapsula|request rejected|web page blocked|site can.t be reached|error 1020|ddos protection|checking your browser|one more step|un instant|einen moment/i;
const BOTWALL_HOST = /perfdrive\.com|validate\.perfdrive|\/cdn-cgi\/challenge-platform\/|hcaptcha\.com|captcha-delivery\.com|geo\.captcha-delivery/i;
const BOTWALL_TEXT = /verify you are (a )?human|checking your browser|enable javascript and cookies to continue|press (and|&) hold|try deleting your cookies|request unsuccessful|incapsula incident|the requested url was rejected|your support id is|access to this page has been denied|performing security verification|ray id/i;

const OVERLAY_VENDORS = [
  { name: "accessiBe", net: /acsbapp|accessibe|acsbap\.com|acsb\.js/i, dom: ["acsb-trigger", "acsb-widget", "accessibe"], globals: ["acsbJS", "AccessiBe"] },
  { name: "UserWay", net: /userway/i, dom: ["userway", "userwayAccessibilityWidget"], globals: ["UserWay", "_userway_config"] },
  { name: "AudioEye", net: /audioeye/i, dom: ["audioeye", "ae-compliance"], globals: ["AudioEye", "ae_compliance"] },
  { name: "EqualWeb", net: /equalweb|nagich/i, dom: ["equalweb", "nagich", "INDmenu"], globals: ["__equalweb", "nagich", "interdeal"] },
  { name: "MaxAccess", net: /maxaccess\.io/i, dom: ["maxaccess"], globals: ["MaxAccess"] },
  { name: "TruAbilities", net: /truabilities/i, dom: ["truabilities"], globals: ["TruAbilities"] },
  { name: "Facil'iti", net: /facil-iti|faciliti\.com|ws\.facil-iti/i, dom: ["facil-iti", "facil_iti"], globals: ["faciliti"] },
  { name: "Recite Me", net: /reciteme/i, dom: ["recite-me", "reciteme"], globals: ["reciteMe", "ReciteMe", "_reciteLoaded"] },
  { name: "User1st", net: /user1st/i, dom: ["user1st"], globals: ["User1st"] },
  { name: "Accessibly", net: /accessibly(app)?\.(com|app)|cdn\.accessibly/i, dom: ["accessibly"], globals: ["accessibly", "__accessibly"] },
  { name: "AccessEase", net: /accessease/i, dom: ["accessease"], globals: ["accessEase", "AccessEase"] },
  { name: "CookieYes accessibility", net: /cya11y/i, dom: ["cya11y"], globals: ["cyA11y"] },
  { name: "Adally", net: /adally/i, dom: ["adally"], globals: ["adally"] },
  { name: "Allyable", net: /allyable/i, dom: ["allyable"], globals: ["allyable"] },
  { name: "Eye-Able", net: /eye-able/i, dom: ["eye-able", "eyeable"], globals: ["EyeAble", "eyeAble"] },
  { name: "ReadSpeaker", net: /readspeaker/i, dom: ["readspeaker", "rs_button"], globals: ["ReadSpeaker", "rspkr"] },
  { name: "Level Access", net: /accessibilityassistant|levelaccess|essentialaccessibility/i, dom: ["essentialaccessibility"], globals: [] },
  { name: "Sienna", net: /sienna-accessibility|accessibility-widget\.js/i, dom: ["asw-menu", "asw-container"], globals: [] },
  { name: "Enable", net: /enable\.co\.il/i, dom: [], globals: [] },
];

// Consent / cookie banner containers from the common consent platforms, plus generic hints.
const CONSENT_SELECTORS = [
  "#onetrust-banner-sdk", "#onetrust-consent-sdk", "#CybotCookiebotDialog", "#didomi-host", "#didomi-notice", "#usercentrics-root", "#usercentrics-cmp-ui", "#uc-banner", "aside#usercentrics-cmp-ui",
  "#truste-consent-track", "#consent_blackbar", ".qc-cmp2-container", "#qc-cmp2-container", "[id^='sp_message_container']", "#cmpbox", "#cmpwrapper",
  "#cookie-law-info-bar", ".cky-consent-container", "#axeptio_overlay", "#tarteaucitronRoot", "#iubenda-cs-banner", "#cookiescript_injected",
  "#CookieReportsBanner", ".cc-window", "#cc-main", "#termly-code-snippet-support", "#hs-eu-cookie-confirmation", "#borlabs-cookie", "#BorlabsCookieBox",
  "#cmplz-cookiebanner-container", ".cmplz-cookiebanner", "#klaro", "#ccc", "#gdpr-cookie-message", "#privacy-consent", "[aria-label*='cookie' i]",
  "[class*='cookie-banner' i]", "[id*='cookie-banner' i]", "[class*='cookieconsent' i]", "[id*='cookieconsent' i]", "[class*='consent-banner' i]", "[id*='consent' i][role='dialog']",
];

const CAPTCHA = [
  { name: "reCAPTCHA", re: /google\.com\/recaptcha|recaptcha\/(api|enterprise)|gstatic\.com\/recaptcha/i },
  { name: "hCaptcha", re: /hcaptcha\.com/i },
  { name: "Cloudflare Turnstile", re: /challenges\.cloudflare\.com\/turnstile/i },
  { name: "Friendly Captcha", re: /friendlycaptcha/i },
  { name: "GeeTest", re: /geetest/i },
  { name: "Arkose", re: /arkoselabs|funcaptcha/i },
];

const within = (p, ms, fallback) => Promise.race([p, new Promise((r) => setTimeout(() => r(fallback), ms))]);
const regDomain = (host) => host.toLowerCase().replace(/^www\d?\./, "").split(".").slice(-3).join(".");

const lastHit = new Map();
async function domainGate(url) {
  let d;
  try { d = regDomain(new URL(url).hostname); } catch { return; }
  for (;;) {
    const wait = (lastHit.get(d) ?? 0) + DOMAIN_GAP_MS - Date.now();
    if (wait <= 0) break;
    await sleep(wait);
  }
  lastHit.set(d, Date.now());
}

const robotsCache = new Map();
async function robotsAllowed(url, ua) {
  const u = new URL(url);
  let rules = robotsCache.get(u.origin);
  if (!rules) {
    rules = { allow: [], disallow: [] };
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 10000);
      const res = await fetch(u.origin + "/robots.txt", { signal: ctl.signal, headers: { "User-Agent": ua } });
      clearTimeout(t);
      if (res.ok && /text\/plain/i.test(res.headers.get("content-type") || "text/plain")) {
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

async function load(page, url, role = "home") {
  const out = { requestedUrl: url, startedAt: new Date().toISOString() };
  const t0 = Date.now();
  let resp = null, navError = "";
  try { resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT }); } catch (e) { navError = String(e.message).split("\n")[0]; }
  await page.waitForNetworkIdle({ idleTime: 500, timeout: 8000 }).catch(() => {});
  await sleep(SETTLE_MS);
  out.loadMs = Date.now() - t0;
  out.httpStatus = resp ? resp.status() : null;
  const href = await within(page.evaluate(() => location.href), 8000, page.url()).catch(() => page.url());
  out.finalUrl = href;
  if (href.startsWith("chrome-error:")) { out.outcome = /TIMED_OUT|Timeout/i.test(navError) ? "timeout" : "chrome-error"; out.error = navError.slice(0, 160); return out; }
  if (navError && !resp) {
    const ready = await within(page.evaluate(() => document.readyState), 8000, null).catch(() => null);
    if (ready !== "interactive" && ready !== "complete") { out.outcome = /Timeout|TIMED_OUT/i.test(navError) ? "timeout" : "nav-error"; out.error = navError.slice(0, 160); return out; }
  }
  const g = await within(page.evaluate(() => {
    const text = (document.body?.innerText || "").trim();
    return { title: (document.title || "").trim().slice(0, 200), links: document.querySelectorAll("a[href]").length, controls: document.querySelectorAll("input:not([type=hidden]), button, select, textarea, [role=button]").length, textLen: text.length, text3k: text.slice(0, 3000).toLowerCase(), hasStructure: !!document.querySelector("h1, main, [role=main], nav, [role=navigation]"), lang: document.documentElement.getAttribute("lang") };
  }).catch((e) => ({ evalError: String(e.message).slice(0, 120) })), 15000, { evalError: "evaluate timeout" });
  Object.assign(out, { title: g.title, linkCount: g.links, textLength: g.textLen, lang: g.lang });
  if (g.evalError) { out.outcome = "nav-error"; out.error = g.evalError; return out; }
  if (BOTWALL_TITLE.test(g.title) || (g.links < 5 && BOTWALL_TEXT.test(g.text3k)) || BOTWALL_HOST.test(href)) { out.outcome = "botwall"; return out; }
  if (out.httpStatus !== null && out.httpStatus >= 400) { out.outcome = "http-error"; return out; }
  // Home and listing pages need real content. Login and sign-up pages are often a bare form with
  // few links, so for those a visible form control and a little text are enough.
  const gate = [];
  if (role === "home" || role === "category") {
    if (g.links < 5) gate.push("links<5");
    if (g.textLen < 200) gate.push("text<200");
  } else {
    if (g.controls < 1 && g.links < 5) gate.push("no controls");
    if (g.textLen < 30) gate.push("text<30");
  }
  out.controls = g.controls;
  out.gateFailures = gate;
  out.outcome = gate.length ? "render-invalid" : "ok";
  return out;
}

async function runAxe(page) {
  try {
    await page.evaluate(AXE_INJECT);
    const res = await Promise.race([
      page.evaluate(async (tags) => {
        const r = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"], iframes: false });
        return { version: window.axe.version, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, tags: v.tags.filter((t) => /^wcag\d/.test(t)), targets: v.nodes.slice(0, 3).map((n) => String(n.target?.[0] ?? "").slice(0, 120)) })) };
      }, AXE_TAGS),
      sleep(60000).then(() => { throw new Error("axe timeout 60s"); }),
    ]);
    res.violationRules = res.violations.length;
    res.violationNodes = res.violations.reduce((n, v) => n + v.nodes, 0);
    return res;
  } catch (e) {
    return { error: String(e.message).split("\n")[0].slice(0, 160) };
  }
}

/** Facts about the page: overlays, statement links, login form and paste blocking, CAPTCHA. */
async function domFacts(page) {
  return page.evaluate((vendors, captchas) => {
    const html = document.documentElement.outerHTML.slice(0, 3_000_000).toLowerCase();
    const scripts = [...document.querySelectorAll("script[src], iframe[src]")].map((s) => s.src.toLowerCase());
    const overlay = [];
    for (const v of vendors) {
      const ev = [];
      for (const d of v.dom) { const lo = d.toLowerCase(); if (document.getElementById(d) || document.querySelector(`[id*="${lo}" i], [class*="${lo}" i]`)) { ev.push(`dom:${d}`); break; } }
      for (const g of v.globals) if (typeof window[g] !== "undefined") { ev.push(`global:${g}`); break; }
      if (scripts.some((s) => new RegExp(v.net, "i").test(s))) ev.push("script");
      if (ev.length) overlay.push({ vendor: v.name, evidence: ev });
    }
    const abs = (h) => { try { return new URL(h, location.href).href; } catch { return null; } };
    const links = [...document.querySelectorAll("a[href]")].map((a) => ({ href: abs(a.getAttribute("href")), text: (a.innerText || a.textContent || a.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 80) })).filter((l) => l.href && /^https?:/.test(l.href));
    const a11yLinks = [...new Set(links.filter((l) => /accessib|barrierefrei|accessibilit[ée]|toegankelijk|accesibilidad|divyang|disabilit/i.test(l.text + " " + l.href)).map((l) => l.href.split("#")[0]))].slice(0, 6);
    const captcha = captchas.filter((c) => scripts.some((s) => new RegExp(c.re, "i").test(s)) || new RegExp(c.re, "i").test(html.slice(0, 1_500_000))).map((c) => c.name);
    const pw = document.querySelector("input[type=password]");
    return { overlay, a11yLinks, captcha, hasPassword: !!pw, generator: document.querySelector('meta[name="generator" i]')?.getAttribute("content")?.slice(0, 80) || "" };
  }, OVERLAY_VENDORS.map((v) => ({ ...v, net: v.net.source })), CAPTCHA.map((c) => ({ name: c.name, re: c.re.source }))).catch((e) => ({ error: String(e.message).slice(0, 120), overlay: [], a11yLinks: [], captcha: [] }));
}

/** 3.3.8: is pasting into credential fields blocked? Dispatches a synthetic paste event; no typing, no submit. */
async function pasteCheck(page) {
  return page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const fields = [...document.querySelectorAll("input[type=password], input[autocomplete~=username], input[type=email], input[name*=user i], input[name*=login i], input[id*=user i], input[name*=client i], input[name*=pan i]")].filter(vis).slice(0, 4);
    return fields.map((el) => {
      const dt = new DataTransfer();
      dt.setData("text/plain", "abc123");
      const ev = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
      el.focus();
      const notPrevented = el.dispatchEvent(ev);
      return { type: el.type, name: (el.name || el.id || "").slice(0, 40), pasteBlocked: !notPrevented, onpasteAttr: el.hasAttribute("onpaste"), autocomplete: el.getAttribute("autocomplete") };
    });
  }).catch((e) => [{ error: String(e.message).slice(0, 120) }]);
}

/** Keyboard pass: Tab through the page; for each stop, check visibility and whether author content covers it entirely. */
async function keyboardPass(page, consentSelectors, { hideConsent = false, shot = null } = {}) {
  if (hideConsent) {
    // Hide consent UI with CSS only (no click, so no consent is given) and undo scroll locks,
    // to measure the page as a visitor sees it after dismissing the banner.
    await page.evaluate((sels) => {
      let hidden = 0;
      for (const sel of sels) { try { for (const n of document.querySelectorAll(sel)) { n.style.setProperty("display", "none", "important"); hidden++; } } catch {} }
      for (const n of [document.documentElement, document.body]) { if (!n) continue; n.style.setProperty("overflow", "visible", "important"); n.removeAttribute("inert"); }
      for (const n of document.querySelectorAll("[inert]")) n.removeAttribute("inert");
      return hidden;
    }, consentSelectors).catch(() => 0);
    await sleep(300);
  }
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur?.(); document.body?.focus?.(); }).catch(() => {});
  const stops = [];
  let lastKey = null, repeats = 0;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    await sleep(120);
    const s = await within(page.evaluate((consentSel) => {
      let el = document.activeElement;
      while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
      if (!el || el === document.body || el === document.documentElement) return { none: true };
      const key = (el.tagName + "|" + (el.id || "") + "|" + (el.className?.toString?.() || "").slice(0, 40) + "|" + (el.getAttribute("href") || "") + "|" + Math.round(el.getBoundingClientRect().top + scrollY));
      if (el.tagName === "IFRAME") return { key, iframe: true };
      const r = el.getBoundingClientRect();
      const vw = innerWidth, vh = innerHeight;
      const visibleBox = r.width > 0 && r.height > 0;
      const inViewport = r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
      const up = (n) => n.parentElement || (n.getRootNode && n.getRootNode().host) || null;
      const isConsent = (node) => { for (let n = node; n && n !== document.body; n = up(n)) { for (const sel of consentSel) { try { if (n.matches(sel)) return true; } catch {} } } return false; };
      const fixedAncestor = (node) => { for (let n = node; n && n !== document.documentElement; n = up(n)) { const p = getComputedStyle(n).position; if (p === "fixed" || p === "sticky") return n; } return null; };
      const selfConsent = isConsent(el);
      // Sample a 3x3 grid inside the element's visible box.
      // A covering element inside a dialog, modal or pop-up (or its backdrop) means focus has left an open
      // pop-up; sticky headers, footers and chat buttons are counted apart from that.
      const isPopup = (node) => { for (let n = node; n && n !== document.body; n = up(n)) { const c = (typeof n.className === "string" ? n.className : "") + " " + (n.id || ""); if (n.getAttribute?.("role") === "dialog" || n.getAttribute?.("aria-modal") === "true" || /modal|popup|pop_up|pop-up|popover|lightbox|overlay|backdrop|wzrk/i.test(c)) return true; } return false; };
      let covered = 0, total = 0, consentCover = 0, otherCover = 0, popupCover = 0, stickyCover = 0;
      const coverers = new Set();
      if (visibleBox && inViewport) {
        for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.2, 0.5, 0.8]) {
          const x = Math.min(vw - 1, Math.max(0, r.left + r.width * fx)), y = Math.min(vh - 1, Math.max(0, r.top + r.height * fy));
          total++;
          let top = document.elementFromPoint(x, y);
          while (top && top.shadowRoot) { const inner = top.shadowRoot.elementFromPoint(x, y); if (!inner || inner === top) break; top = inner; }
          if (!top || top === el || el.contains(top) || top.contains(el) || (el.getRootNode() !== document && el.getRootNode().host?.contains(top) && top.contains?.(el.getRootNode().host))) continue;
          // Label wrapping an input, or a shared parent button: treat elements in the same control as not covering.
          if (top.closest("label") && top.closest("label").contains(el)) continue;
          covered++;
          const fa = fixedAncestor(top);
          if (isConsent(top)) consentCover++;
          else if (fa) { otherCover++; if (isPopup(top)) popupCover++; else stickyCover++; coverers.add((fa.tagName + (fa.id ? "#" + fa.id : "") + (fa.className && typeof fa.className === "string" ? "." + fa.className.trim().split(/\s+/)[0] : "")).slice(0, 60)); }
        }
      }
      const cs = getComputedStyle(el);
      return {
        key, tag: el.tagName.toLowerCase(), role: el.getAttribute("role") || "",
        text: (el.innerText || el.getAttribute("aria-label") || el.value || "").replace(/\s+/g, " ").trim().slice(0, 50),
        visibleBox, inViewport, selfConsent,
        fullyCovered: total > 0 && covered === total,
        fullyByConsent: total > 0 && covered === total && consentCover > 0 && otherCover === 0,
        fullyByOther: total > 0 && covered === total && otherCover > 0,
        fullyBySticky: total > 0 && covered === total && stickyCover > 0 && popupCover === 0 && consentCover === 0,
        fullyByPopup: total > 0 && covered === total && popupCover > 0,
        coverers: [...coverers],
        outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0,
        boxShadow: cs.boxShadow !== "none",
      };
    }, consentSelectors), 5000, { evalTimeout: true }).catch(() => ({ evalError: true }));
    if (s.none || s.evalError || s.evalTimeout) { if (stops.length) break; else continue; }
    if (s.key === lastKey) { if (++repeats > 2) break; continue; }
    if (stops.some((x) => x.key === s.key)) break; // wrapped around
    lastKey = s.key; repeats = 0;
    stops.push(s);
    if (shot && s.fullyCovered && !shot.taken) {
      shot.taken = true;
      await page.screenshot({ path: shot.path }).catch(() => {});
      s.shot = shot.path;
    }
  }
  return stops.map(({ key, ...rest }) => rest);
}

async function scanEntity(browser, ent, ua) {
  const rec = { id: ent.id, name: ent.name, scanner: SCANNER_VERSION, axeVersion: AXE_PKG, axeTags: AXE_TAGS, userAgent: ua, startedAt: new Date().toISOString(), pages: [] };
  const t0 = Date.now();
  const page = await browser.newPage();
  await page.setUserAgent(ua);
  await page.setViewport({ width: 1280, height: 800 });
  await page.setBypassServiceWorker(true);
  page.setDefaultTimeout(20000);
  const net = new Set();
  page.on("request", (r) => { const u = r.url(); for (const v of OVERLAY_VENDORS) if (v.net.test(u)) net.add(v.name); });
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  try {
    for (const [i, pg] of ent.pages.entries()) {
      if (!pg.url) continue;
      if (i > 0) await sleep(PAGE_GAP_MS);
      const p = { role: pg.role, url: pg.url };
      if (!(await robotsAllowed(pg.url, ua).catch(() => true))) { p.outcome = "robots-disallowed"; rec.pages.push(p); continue; }
      await domainGate(pg.url);
      try { await netGate(new URL(pg.url).hostname, NET_GAP_MS); } catch {}
      net.clear();
      Object.assign(p, await load(page, pg.url, pg.role));
      if (p.outcome === "ok") {
        p.axe = await runAxe(page);
        const dom = await domFacts(page);
        p.overlay = [...new Map([...(dom.overlay ?? []).map((o) => [o.vendor, o]), ...[...net].map((n) => [n, { vendor: n, evidence: ["network"] }])]).values()];
        p.a11yLinks = dom.a11yLinks;
        p.captcha = dom.captcha;
        p.hasPassword = dom.hasPassword;
        if (dom.hasPassword || pg.role === "login") p.paste = await pasteCheck(page);
        await page.reload({ waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT }).catch(() => {});
        await page.waitForNetworkIdle({ idleTime: 500, timeout: 6000 }).catch(() => {});
        await sleep(2000);
        p.keyboard = await within(keyboardPass(page, CONSENT_SELECTORS), 90000, null);
        const shot = SHOTS ? { path: path.join(SHOTS, `${ent.id}-${pg.role}.png`) } : null;
        p.keyboardNoConsent = await within(keyboardPass(page, CONSENT_SELECTORS, { hideConsent: true, shot }), 90000, null);
      }
      rec.pages.push(p);
    }
  } catch (e) {
    rec.error = String(e.message).split("\n")[0].slice(0, 200);
  } finally {
    await page.close().catch(() => {});
  }
  rec.homeOutcome = rec.pages[0]?.outcome ?? "not-visited";
  rec.measurable = rec.homeOutcome === "ok";
  rec.finishedAt = new Date().toISOString();
  rec.ms = Date.now() - t0;
  return rec;
}

const entities = JSON.parse(await fs.readFile(IN, "utf8"));
await fs.mkdir(path.dirname(OUT), { recursive: true });
const latest = new Map((await readJsonl(OUT)).map((d) => [d.id, d]));
let todo = entities.filter((e) => { const d = latest.get(e.id); return !d || (flag("retry-failed") && !d.measurable); });
if (LIMIT) todo = todo.slice(0, LIMIT);
console.error(`${latest.size} done, ${todo.length} to scan, axe ${AXE_PKG}`);

async function launch() {
  // Under load Chrome can be slow to start; retry instead of ending the run.
  for (let attempt = 1; ; attempt++) {
    try {
      return await puppeteer.launch({ headless: true, executablePath: CHROME, timeout: 90000, args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--force-color-profile=srgb", "--hide-scrollbars"] });
    } catch (e) {
      if (attempt >= 4) throw e;
      console.error(`chrome launch failed (${attempt}): ${String(e.message).slice(0, 80)}`);
      await sleep(10000 * attempt);
    }
  }
}
const queue = [...todo];
let n = 0;
async function worker() {
  let browser = await launch();
  const version = (await browser.version()).replace(/^.*\//, "");
  const ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version.split(".")[0]}.0.0.0 Safari/537.36`;
  let since = 0;
  while (queue.length) {
    const ent = queue.shift();
    let r;
    try {
      r = await Promise.race([scanEntity(browser, ent, ua), sleep(720000).then(() => { throw new Error("entity timeout"); })]);
    } catch (e) {
      r = { id: ent.id, name: ent.name, homeOutcome: "scanner-error", measurable: false, error: String(e.message).slice(0, 200), finishedAt: new Date().toISOString() };
      try { await browser.close(); } catch {}
      browser = await launch(); since = 0;
    }
    r.chromeVersion = version;
    await fs.appendFile(OUT, JSON.stringify(r) + "\n");
    console.error(`[${++n}/${todo.length}] ${ent.id} ${ent.name} :: ${r.pages?.map((p) => `${p.role}:${p.outcome}`).join(" ") ?? r.homeOutcome} ${((r.ms ?? 0) / 1000).toFixed(0)}s`);
    if (++since >= 10) { try { await browser.close(); } catch {} browser = await launch(); since = 0; }
  }
  try { await browser.close(); } catch {}
}
await Promise.all(Array.from({ length: Math.max(1, Math.min(CONCURRENCY, todo.length)) }, () => worker()));
console.error(`finished ${n}`);
