/** Combobox (editable, list autocomplete) checks. Expectations and their sources are in expectations.mjs. */
import { sleep, settle, focusEl } from "../lib.mjs";

export const POPUP = '[role="listbox"]';
const IDS = ["combobox.role", "combobox.expanded", "combobox.controls", "combobox.popup-roles", "combobox.arrow-down", "combobox.active-option", "combobox.enter-accepts", "combobox.escape"];

const read = (input) => input.evaluate((el) => {
  const c = window.__clb;
  const ref = (attr) => { const id = el.getAttribute(attr); return id ? document.getElementById(id.trim().split(/\s+/)[0]) : null; };
  const controlled = ref("aria-controls"), owned = ref("aria-owns");
  let popup = [controlled, owned].find((p) => p && c.shown(p)) || null;
  if (!popup) popup = c.fresh('[role="listbox"], [role="grid"], [role="tree"]');
  const a = c.deepActive();
  const adId = el.getAttribute("aria-activedescendant");
  const ad = adId ? document.getElementById(adId) : null;
  let activeEl = ad, via = ad ? "aria-activedescendant" : null;
  if (!activeEl && a && a !== el && /^(option|gridcell|row|treeitem)$/.test(c.role(a))) { activeEl = a; via = "focus"; }
  const options = popup ? [...popup.querySelectorAll('[role="option"]')].filter(c.visible) : [];
  const popupList = popup && !/^(listbox|grid|tree|dialog)$/.test(popup.getAttribute("role") || "") ? popup.querySelector('[role="listbox"], [role="grid"], [role="tree"]') : null;
  return {
    role: el.getAttribute("role"), tag: el.tagName.toLowerCase(), expanded: el.getAttribute("aria-expanded"), controls: el.getAttribute("aria-controls"), owns: el.getAttribute("aria-owns"),
    autocomplete: el.getAttribute("aria-autocomplete"), haspopup: el.getAttribute("aria-haspopup"), value: el.value ?? "", name: c.name(el).slice(0, 60),
    controlsFound: !!controlled, controlsShown: !!controlled && c.shown(controlled), controlsRole: controlled ? controlled.getAttribute("role") : null, controlsContainsList: !!controlled && !!controlled.querySelector('[role="listbox"]'),
    popupShown: !!popup, popupRole: popup ? popup.getAttribute("role") : null, innerListRole: popupList ? popupList.getAttribute("role") : null, optionCount: options.length,
    activeDescendant: adId, activeFound: !!activeEl, activeVia: via, activeRole: activeEl ? c.role(activeEl) : null, activeSelected: activeEl ? activeEl.getAttribute("aria-selected") : null,
    activeText: activeEl ? c.text(activeEl).slice(0, 80) : null, activeInPopup: !!(activeEl && popup && popup.contains(activeEl)),
    focusOnInput: a === el, focus: c.desc(a),
  };
});

export async function run(ctx, input) {
  const { page, t } = ctx;
  const f = ctx.facts;
  // A demo listed in targets.json as starting open is closed with one Escape first, so that every
  // check begins at the closed input like the other demos.
  if (t.startsOpen) {
    const before = await read(input);
    f.initiallyOpen = before.expanded === "true" || before.controlsShown;
    if (f.initiallyOpen) {
      ctx.note("The list was open when the page loaded. Focus was placed on the input and Escape was pressed once to close it before the checks began.");
      if (!(await focusEl(page, input))) { for (const id of IDS) ctx.cnt(id, "The input could not be focused."); return; }
      await ctx.press("Escape", 600);
      const after = await read(input);
      if (after.expanded === "true" || after.controlsShown) { for (const id of IDS) ctx.cnt(id, "The demo's list was open at load and did not close with Escape, so the test could not start from the closed input."); return; }
    }
  }
  // Lists already on the page (other demos) are ignored: only one the input names, or one that appears later, counts.
  await page.evaluate(() => window.__clb.snapshot('[role="listbox"], [role="grid"], [role="tree"]'));
  f.closed = await read(input);
  if (!(await focusEl(page, input))) { for (const id of IDS) ctx.cnt(id, "The input could not be focused."); return; }
  await sleep(500);
  f.afterFocus = await read(input);

  // Down Arrow: up to two presses, then (only if the list is still closed) type a character and try again.
  let presses = 0, typed = null, s = f.afterFocus;
  const down = async () => { await ctx.press("ArrowDown", 350); presses++; s = await read(input); };
  await down();
  if (!s.activeFound) await down();
  if (!s.popupShown && !s.activeFound) {
    typed = t.typeChar || "a";
    await page.keyboard.type(typed, { delay: 60 });
    ctx.keys.push({ key: `type "${typed}"`, focus: await page.evaluate(() => window.__clb.active()) });
    await sleep(700);
    presses = 0;
    await down();
    if (!s.activeFound) await down();
  }
  f.typed = typed;
  f.downPresses = presses;
  f.open = s;
  if (s.popupShown && ctx.onOpen) {
    const popup = await page.evaluateHandle((el) => { const c = window.__clb; const id = (el.getAttribute("aria-controls") || el.getAttribute("aria-owns") || "").trim().split(/\s+/)[0]; const p = id ? document.getElementById(id) : null; return p && c.shown(p) ? p : c.fresh('[role="listbox"], [role="grid"], [role="tree"]'); }, input);
    const el = popup.asElement();
    if (el) { f.popupHtml = await el.evaluate((p) => window.__clb.html(p, 20000)); await ctx.onOpen(el); }
  }

  let afterEnter = null;
  if (s.activeFound) {
    await ctx.press("Enter", 500);
    afterEnter = await read(input);
    f.afterEnter = afterEnter;
  }

  // Escape: reopen the list first.
  let esc = null;
  if (afterEnter && !afterEnter.popupShown) {
    await ctx.press("ArrowDown", 400);
    let r = await read(input);
    if (!r.popupShown) {
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type(t.typeChar || "a", { delay: 60 });
      ctx.keys.push({ key: `select all, type "${t.typeChar || "a"}"`, focus: await page.evaluate(() => window.__clb.active()) });
      await sleep(700);
      r = await read(input);
    }
    if (r.popupShown) {
      await ctx.press("Escape", 500);
      const after = await read(input);
      await settle(page);
      esc = { closed: !after.popupShown, expanded: after.expanded, focusOnInput: after.focusOnInput, focus: after.focus };
    }
  } else if (s.popupShown) {
    await ctx.press("Escape", 500);
    const after = await read(input);
    esc = { closed: !after.popupShown, expanded: after.expanded, focusOnInput: after.focusOnInput, focus: after.focus };
  }
  f.escape = esc;

  const q = (v) => (v == null ? "absent" : `"${v}"`);
  ctx.set("combobox.role", f.closed.role === "combobox", `The text input's role attribute was ${q(f.closed.role)}.`);
  if (!s.popupShown) {
    for (const id of ["combobox.expanded", "combobox.controls", "combobox.popup-roles", "combobox.arrow-down", "combobox.active-option", "combobox.enter-accepts", "combobox.escape"]) ctx.cnt(id, "No list popup appeared after Down Arrow or after typing a character, so the open state could not be tested.");
    return;
  }
  ctx.set("combobox.expanded", s.expanded === "true" && (f.closed.expanded === "false" || f.closed.expanded === null), `aria-expanded was ${q(f.closed.expanded)} while the list was closed and ${q(s.expanded)} while it was open.`);
  ctx.set("combobox.controls", s.controlsFound && s.controlsShown, s.controls ? `aria-controls="${s.controls}" did not point at a displayed element while the list was open.` : `aria-controls was absent while the list was open${s.owns ? " (aria-owns was used instead)" : ""}.`);
  const listRole = s.popupRole && /^(listbox|grid|tree|dialog)$/.test(s.popupRole) ? s.popupRole : s.innerListRole;
  ctx.set("combobox.popup-roles", !!listRole && (listRole !== "listbox" || s.optionCount > 0), listRole ? `The popup had role "${listRole}" but contained no element with role "option".` : `The popup's role was ${q(s.popupRole)}, not listbox, grid, tree or dialog.`);
  if (s.activeFound) ctx.pass("combobox.arrow-down", `An option was active after ${presses} Down Arrow press${presses === 1 ? "" : "es"}${typed ? ` (after typing "${typed}" to open the list)` : ""}.`);
  else ctx.fail("combobox.arrow-down", `After ${presses} Down Arrow presses the list was shown but no option was active (no aria-activedescendant, and focus was on ${s.focus}).`);
  if (!s.activeFound) {
    ctx.cnt("combobox.active-option", "No option became active, so how it is exposed could not be observed.");
    ctx.cnt("combobox.enter-accepts", "No option became active, so Enter was not pressed.");
  } else {
    ctx.set("combobox.active-option", s.activeRole === "option" || /^(gridcell|row|treeitem)$/.test(s.activeRole || ""), `The active element (${s.activeVia}) had role ${q(s.activeRole)}.`);
    const norm = (x) => (x || "").replace(/\s+/g, " ").trim().toLowerCase();
    const v = norm(afterEnter.value), o = norm(s.activeText);
    // Exact match only (case and spacing aside). A partial match is left for a person to judge.
    const accepted = !afterEnter.popupShown && v.length > 0 && v === o;
    ctx.set("combobox.enter-accepts", accepted, afterEnter.popupShown ? "The list was still shown after Enter." : `After Enter the input's value was "${afterEnter.value}"; the active option's text was "${s.activeText}".`);
  }
  if (!esc) ctx.cnt("combobox.escape", "The list could not be opened again after a value was chosen, so Escape was not pressed.");
  else ctx.set("combobox.escape", esc.closed && esc.focusOnInput, !esc.closed ? "The list was still shown after Escape." : `Escape closed the list, and focus was then on ${esc.focus}, not the input.`);
}
