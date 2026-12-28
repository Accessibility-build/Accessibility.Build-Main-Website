/** Accordion checks. Expectations and their sources are in expectations.mjs. */
import { sleep, focusEl, yn } from "../lib.mjs";

// Header controls are found by aria-expanded (or the native summary element), whatever their role,
// so a header that is not a button is reported by the heading-button check. Buttons inside headings
// that lack aria-expanded are counted separately, so a missing attribute is reported too.
export const HEADERS = "[aria-expanded], summary";
const IDS = ["accordion.keyboard-toggle", "accordion.expanded-state", "accordion.controls", "accordion.heading-button"];
const countUnmarked = (scope) => scope.evaluate((root) => [...root.querySelectorAll('h1 button, h2 button, h3 button, h4 button, h5 button, h6 button, [role="heading"] button, [role="heading"] [role="button"]')].filter((b) => window.__clb.visible(b) && !b.hasAttribute("aria-expanded")).length);

const read = (scope, sel) => scope.evaluate((root, sel) => {
  const c = window.__clb;
  const heads = [...root.querySelectorAll(sel)].filter(c.visible);
  return heads.map((h) => {
    const isSummary = h.tagName === "SUMMARY";
    const details = isSummary ? h.closest("details") : null;
    const id = h.getAttribute("aria-controls");
    const panel = id ? document.getElementById(id) : null;
    const heading = h.closest('h1, h2, h3, h4, h5, h6, [role="heading"]');
    const panelShown = isSummary ? !!details?.open : panel ? c.shown(panel) && panel.getBoundingClientRect().height > 1 : null;
    return {
      name: c.name(h).slice(0, 40), tag: h.tagName.toLowerCase(), role: c.role(h), expanded: isSummary ? String(!!details?.open) : h.getAttribute("aria-expanded"), native: isSummary,
      controls: id, panelFound: !!panel, panelShown, panelRole: panel ? panel.getAttribute("role") : null,
      disabled: h.disabled === true || h.getAttribute("aria-disabled") === "true",
      heading: heading && root.contains(heading) ? heading.tagName.toLowerCase() + (heading.getAttribute("role") === "heading" ? `[role=heading][aria-level=${heading.getAttribute("aria-level")}]` : "") : null,
    };
  });
}, sel);

export async function run(ctx, scope) {
  const { page, t } = ctx;
  const sel = t.headers || HEADERS;
  const f = ctx.facts;
  const s0 = await read(scope, sel);
  f.initial = s0;
  f.headingButtonsWithoutExpanded = await countUnmarked(scope);
  if (s0.length < 2) {
    for (const id of IDS) ctx.cnt(id, `Found ${s0.length} accordion header control(s) with aria-expanded in the demo, so it could not be tested.`);
    if (f.headingButtonsWithoutExpanded >= 2) ctx.fail("accordion.expanded-state", `${f.headingButtonsWithoutExpanded} buttons inside headings had no aria-expanded.`);
    return;
  }
  const handle = async (i) => (await scope.evaluateHandle((root, [sel, i]) => [...root.querySelectorAll(sel)].filter(window.__clb.visible)[i], [sel, i])).asElement();
  const toggle = async (key, pick) => {
    const before = await read(scope, sel);
    const i = pick(before);
    if (i < 0) return { tried: false };
    const h = await handle(i);
    if (!h || !(await focusEl(page, h))) return { tried: false };
    await ctx.press(key, 300);
    await sleep(600);
    const after = await read(scope, sel);
    return { tried: true, index: i, name: before[i].name, expandedAfter: after[i]?.expanded, panelShownAfter: after[i]?.panelShown, after };
  };
  const collapsed = (list, not = -1) => { const i = list.findIndex((h, k) => k !== not && !h.disabled && h.expanded === "false"); return i >= 0 ? i : list.findIndex((h) => !h.disabled && h.expanded === "false"); };
  const e = await toggle("Enter", (list) => collapsed(list));
  f.enter = e;
  const sp = await toggle("Space", (list) => collapsed(list, e.tried ? e.index : -1));
  f.space = sp;
  const ok = (r) => r.tried && r.expandedAfter === "true" && r.panelShownAfter !== false;

  if (!e.tried && !sp.tried) ctx.cnt("accordion.keyboard-toggle", "No collapsed, enabled header was found to expand.");
  else {
    const said = `Enter${e.tried ? ` on "${e.name}" expanded it: ${yn(ok(e))}` : " was not tried"}. Space${sp.tried ? ` on "${sp.name}" expanded it: ${yn(ok(sp))}` : " was not tried"}.`;
    f.keys = said;
    if (ok(e) || ok(sp)) ctx.pass("accordion.keyboard-toggle", said);
    else ctx.fail("accordion.keyboard-toggle", `Neither Enter nor Space on a collapsed header expanded its panel. ${said}`);
  }
  const snaps = [s0, e.after, sp.after].filter(Boolean);
  const missing = s0.filter((h) => h.expanded === null).length + f.headingButtonsWithoutExpanded;
  const mismatch = [];
  for (const snap of snaps) for (const h of snap) if (h.panelShown !== null && (h.expanded === "true") !== h.panelShown) mismatch.push(`"${h.name}" had aria-expanded="${h.expanded}" while its panel was ${h.panelShown ? "shown" : "hidden"}`);
  ctx.set("accordion.expanded-state", missing === 0 && mismatch.length === 0, missing ? `${missing} header control(s) had no aria-expanded.` : `${mismatch[0]}.`);
  const last = snaps[snaps.length - 1];
  const open = last.filter((h) => h.expanded === "true" && !h.native);
  const natives = last.every((h) => h.native);
  if (natives) ctx.na("accordion.controls", "The demo uses native details and summary elements, which need no aria-controls.");
  else if (open.length === 0) ctx.cnt("accordion.controls", "No header was expanded, so aria-controls could not be checked against a displayed panel.");
  else { const bad = open.find((h) => !h.controls || !h.panelFound); ctx.set("accordion.controls", !bad, bad ? (bad.controls ? `aria-controls="${bad.controls}" on the expanded header "${bad.name}" did not match any element id.` : `The expanded header "${bad.name}" had no aria-controls.`) : ""); }
  const noHeading = s0.filter((h) => !h.heading);
  const notButton = s0.filter((h) => h.role !== "button");
  ctx.set("accordion.heading-button", noHeading.length === 0 && notButton.length === 0, notButton.length ? `${notButton.length} header control(s) did not have the button role.` : `${noHeading.length} of ${s0.length} header buttons were not inside a heading element (h1 to h6, or role="heading").`);
}
