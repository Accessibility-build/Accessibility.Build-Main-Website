/** Tabs checks. Expectations and their sources are in expectations.mjs. */
import { sleep, settle, focusEl } from "../lib.mjs";

const IDS = ["tabs.roles", "tabs.selected-state", "tabs.controls", "tabs.panel-labelled", "tabs.arrow-next", "tabs.arrow-previous", "tabs.wrap", "tabs.keyboard-activate", "tabs.single-tab-stop", "tabs.tab-to-panel"];

const read = (tablist, scope) => tablist.evaluate((tl, root) => {
  const c = window.__clb;
  const owner = (x) => x.closest('[role="tablist"]');
  const tabs = [...tl.querySelectorAll('[role="tab"]')].filter((x) => (owner(x) === tl || !owner(x)) && c.visible(x));
  const a = c.deepActive();
  const disabled = (x) => x.getAttribute("aria-disabled") === "true" || x.hasAttribute("disabled") || x.hasAttribute("data-disabled");
  const selected = tabs.map((x, i) => (x.getAttribute("aria-selected") === "true" ? i : -1)).filter((i) => i >= 0);
  const sel = selected.length === 1 ? tabs[selected[0]] : null;
  const controlled = sel && sel.getAttribute("aria-controls") ? document.getElementById(sel.getAttribute("aria-controls")) : null;
  // The displayed panel: the one the selected tab controls, else a shown tabpanel inside the demo.
  // The search never leaves the demo, so a tab panel that belongs to the documentation page is not picked up.
  let panel = controlled && c.shown(controlled) ? controlled : null;
  if (!panel) panel = [...root.querySelectorAll('[role="tabpanel"]')].filter(c.shown)[0] || null;
  const inPanel = !!(panel && a && (a === panel || panel.contains(a)));
  return {
    tablistRole: tl.getAttribute("role"), orientation: tl.getAttribute("aria-orientation"), count: tabs.length,
    names: tabs.map((x) => c.name(x).slice(0, 24)), enabled: tabs.map((x) => !disabled(x)), ariaSelected: tabs.map((x) => x.getAttribute("aria-selected")), tabindex: tabs.map((x) => x.getAttribute("tabindex")),
    controls: tabs.map((x) => x.getAttribute("aria-controls")), selected,
    selectedControlsFound: !!controlled, selectedControlsIsShownPanel: !!controlled && controlled === panel, controlledRole: controlled ? controlled.getAttribute("role") : null,
    panelFound: !!panel, panelRole: panel ? panel.getAttribute("role") : null, panelTabindex: panel ? panel.getAttribute("tabindex") : null,
    panelLabelledby: panel ? panel.getAttribute("aria-labelledby") : null, panelLabelIsSelectedTab: !!(panel && sel && sel.id && (panel.getAttribute("aria-labelledby") || "").split(/\s+/).includes(sel.id)),
    panelTabbables: panel ? c.tabbables(panel).length : 0,
    focusIndex: a ? tabs.indexOf(a) : -1, focusInPanel: inPanel, focusOnPanel: !!panel && a === panel, focus: c.desc(a),
  };
}, scope);
const step = (enabled, from, dir) => { const n = enabled.length; for (let k = 1; k <= n; k++) { const i = (from + dir * k + n * k) % n; if (enabled[i]) return i; } return from; };

export async function run(ctx, scope) {
  const { page } = ctx;
  const f = ctx.facts;
  // The tab list is found by its role. Where no element has it, the tabs' common parent stands in,
  // so that a missing tablist role is a failed role check and not an untested demo.
  const tablist = (await scope.evaluateHandle((root) => {
    if (root.getAttribute("role") === "tablist") return root;
    const tl = root.querySelector('[role="tablist"]');
    if (tl) return tl;
    const tabs = [...root.querySelectorAll('[role="tab"]')].filter(window.__clb.visible);
    return tabs.length >= 2 ? tabs[0].parentElement : null;
  })).asElement();
  if (!tablist) { for (const id of IDS) ctx.cnt(id, 'No element with role "tablist" or role "tab" was found in the demo, so it could not be tested.'); return; }
  const readNow = () => read(tablist, scope);
  const s0 = await readNow();
  f.initial = s0;
  if (s0.count < 2) { for (const id of IDS) ctx.cnt(id, `The tab list contained ${s0.count} element(s) with role "tab", so the demo could not be tested.`); return; }
  const vertical = s0.orientation === "vertical";
  const NEXT = vertical ? "ArrowDown" : "ArrowRight", PREV = vertical ? "ArrowUp" : "ArrowLeft";
  const start = s0.selected.length === 1 ? s0.selected[0] : s0.enabled.indexOf(true);
  const startTab = await tablist.evaluateHandle((tl, i) => [...tl.querySelectorAll('[role="tab"]')].filter((x) => (x.closest('[role="tablist"]') === tl || !x.closest('[role="tablist"]')) && window.__clb.visible(x))[i], start);
  if (!(await focusEl(page, startTab.asElement()))) { for (const id of IDS.slice(4)) ctx.cnt(id, "The selected tab could not be focused."); }
  else {
    const first = s0.enabled.indexOf(true), last = s0.enabled.lastIndexOf(true);
    // Next, and whether selection follows focus.
    await ctx.press(NEXT, 350);
    const s1 = await readNow();
    const expectNext = step(s0.enabled, start, 1);
    let mode = s1.selected.length === 1 && s1.selected[0] === s1.focusIndex && s1.focusIndex !== start ? "automatic" : null;
    let activated = mode === "automatic";
    if (!activated && s1.focusIndex >= 0 && s1.focusIndex !== start) {
      await ctx.press("Enter", 350);
      let s = await readNow();
      if (s.selected.length === 1 && s.selected[0] === s1.focusIndex) { activated = true; mode = "manual (Enter)"; }
      else { await ctx.press("Space", 350); s = await readNow(); if (s.selected.length === 1 && s.selected[0] === s1.focusIndex) { activated = true; mode = "manual (Space)"; } }
    }
    f.activation = mode;
    const sAct = await readNow();
    f.afterActivate = sAct;
    // Previous.
    await ctx.press(PREV, 350);
    const s2 = await readNow();
    // Wrap: go to the first tab, press Previous (expect the last), then Next (expect the first).
    let cur = s2.focusIndex, guard = 0;
    while (cur !== first && cur >= 0 && guard++ < s0.count) { await ctx.press(PREV, 300); const s = await readNow(); if (s.focusIndex === cur) break; cur = s.focusIndex; }
    let wrap = null;
    if (cur === first) {
      await ctx.press(PREV, 350);
      const w1 = await readNow();
      await ctx.press(NEXT, 350);
      const w2 = await readNow();
      wrap = { fromFirstPrev: w1.focusIndex, thenNext: w2.focusIndex, focusAfterPrev: w1.focus };
    }
    f.arrows = { start, afterNext: s1.focusIndex, expectNext, afterPrev: s2.focusIndex, wrap, first, last };
    // Tab from the selected tab.
    let s3 = await readNow();
    if (s3.focusIndex >= 0 && !(s3.selected.length === 1 && s3.selected[0] === s3.focusIndex)) { await ctx.press("Enter", 350); s3 = await readNow(); }
    f.beforeTab = s3;
    await ctx.tab(false, 350);
    await settle(page);
    const s4 = await readNow();
    f.afterTab = s4;

    ctx.set("tabs.arrow-next", s1.focusIndex === expectNext && expectNext !== start, s1.focusIndex < 0 ? `After ${NEXT}, focus was on ${s1.focus}, not a tab.` : `${NEXT} moved focus from tab ${start + 1} to tab ${s1.focusIndex + 1}; tab ${expectNext + 1} was expected.`);
    ctx.set("tabs.arrow-previous", s2.focusIndex === start && s1.focusIndex !== start, s2.focusIndex < 0 ? `After ${PREV}, focus was on ${s2.focus}, not a tab.` : `${PREV} moved focus from tab ${s1.focusIndex + 1} to tab ${s2.focusIndex + 1}; tab ${start + 1} was expected.`);
    if (!wrap) ctx.cnt("tabs.wrap", "Focus could not be moved to the first tab with the arrow keys, so wrapping was not tried.");
    else ctx.set("tabs.wrap", wrap.fromFirstPrev === last && wrap.thenNext === first, wrap.fromFirstPrev !== last ? `${PREV} on the first tab left focus on ${wrap.fromFirstPrev >= 0 ? `tab ${wrap.fromFirstPrev + 1}` : wrap.focusAfterPrev}, not the last tab.` : `${NEXT} on the last tab left focus on tab ${wrap.thenNext + 1}, not the first tab.`);
    if (activated) ctx.pass("tabs.keyboard-activate", `Activation: ${mode}.`);
    else ctx.fail("tabs.keyboard-activate", "A tab reached with the arrow keys was not selected on focus, with Enter or with Space.");
    const selOk = s0.selected.length === 1 && activated && sAct.selected.length === 1 && sAct.selected[0] !== start;
    ctx.set("tabs.selected-state", selOk, s0.selected.length !== 1 ? `${s0.selected.length} tabs had aria-selected="true" at load.` : 'aria-selected="true" did not move to the newly activated tab.');
    if (s3.focusIndex < 0) { ctx.cnt("tabs.single-tab-stop", "Focus was not on a tab before Tab was pressed."); ctx.cnt("tabs.tab-to-panel", "Focus was not on a tab before Tab was pressed."); }
    else {
      ctx.set("tabs.single-tab-stop", s4.focusIndex < 0, `Tab from the selected tab moved focus to another tab (tab ${s4.focusIndex + 1}).`);
      ctx.set("tabs.tab-to-panel", s4.focusInPanel, s4.focusIndex >= 0 ? `Tab from the selected tab moved focus to tab ${s4.focusIndex + 1}, not into the panel.` : `Tab from the selected tab moved focus to ${s4.focus}, outside the tab panel; the panel had ${s4.panelTabindex === null ? "no tabindex" : `tabindex="${s4.panelTabindex}"`} and ${s4.panelTabbables} focusable element(s).`);
    }
  }
  ctx.set("tabs.roles", s0.tablistRole === "tablist" && s0.count >= 2 && s0.panelRole === "tabpanel", s0.panelFound ? `The panel's role was "${s0.panelRole}".` : 'No displayed element with role "tabpanel" was found for the tab list.');
  ctx.set("tabs.controls", s0.selectedControlsIsShownPanel && s0.controlledRole === "tabpanel", s0.selected.length !== 1 ? "No single selected tab was found." : s0.controls[s0.selected[0]] ? `The selected tab's aria-controls="${s0.controls[s0.selected[0]]}" did not point at the displayed tab panel.` : "The selected tab had no aria-controls.");
  ctx.set("tabs.panel-labelled", s0.panelLabelIsSelectedTab, !s0.panelFound ? "No displayed tab panel was found." : s0.panelLabelledby ? `The panel's aria-labelledby="${s0.panelLabelledby}" did not include the selected tab's id.` : "The displayed tab panel had no aria-labelledby.");
  await sleep(50);
}
