/** Modal dialog checks. Expectations and their sources are in expectations.mjs. */
import { sleep, waitFresh, findUnroledPopup, isShown, waitHidden, settle, focusEl, yn } from "../lib.mjs";

const DIALOG = '[role="dialog"], [role="alertdialog"], dialog[open]';
export const POPUP = DIALOG;
const IDS = ["dialog.open-keyboard", "dialog.open-enter-space", "dialog.focus-in", "dialog.tab-contained", "dialog.escape-closes", "dialog.keyboard-exit", "dialog.focus-returns", "dialog.role", "dialog.name", "dialog.modal-state"];

async function openWith(ctx, trigger, key, sel) {
  const { page } = ctx;
  if (!(await focusEl(page, trigger))) return { opened: false, focusFailed: true };
  await page.evaluate((s) => { window.__clb.snapshot(s); window.__clb.markAll(); }, sel);
  await ctx.press(key);
  let dlg = await waitFresh(page, sel, 3000);
  // No element with a dialog role appeared. Look for the popup another way, so that a dialog
  // without the role is a failed role check and not an untested demo.
  if (!dlg) { dlg = await findUnroledPopup(page, trigger); if (dlg) ctx.facts.foundWithoutRole = true; }
  return { opened: !!dlg, dlg };
}

export async function run(ctx, trigger) {
  const { page, t } = ctx;
  const sel = t.popup || DIALOG;
  const f = ctx.facts;

  const first = await openWith(ctx, trigger, "Enter", sel);
  f.openedWithEnter = first.opened;
  let dlg = first.dlg;
  let openKey = "Enter";
  if (!first.opened) {
    const second = await openWith(ctx, trigger, "Space", sel);
    f.openedWithSpace = second.opened;
    dlg = second.dlg;
    openKey = "Space";
  }
  if (!dlg) {
    // Does the demo respond at all? A mouse click separates "not interactive" from "no keyboard support".
    await page.evaluate((s) => { window.__clb.snapshot(s); window.__clb.markAll(); }, sel);
    await trigger.click({ timeout: 3000 }).catch(() => {});
    const byClick = (await waitFresh(page, sel, 3000)) || (await findUnroledPopup(page, trigger));
    f.openedWithClick = !!byClick;
    if (!byClick) {
      for (const id of IDS) ctx.cnt(id, "No dialog appeared after Enter, Space or a mouse click on the trigger, so the demo could not be tested.");
      return;
    }
    ctx.fail("dialog.open-keyboard", "The dialog opened with a mouse click but not with Enter or Space on the trigger.");
    for (const id of IDS.slice(1)) ctx.cnt(id, "The dialog did not open from the keyboard, so the remaining keyboard checks were not run.");
    return;
  }

  await sleep(450);
  f.focusAfterOpen = await settle(page);
  const info = await dlg.evaluate((d) => {
    const c = window.__clb;
    const active = c.deepActive();
    const lb = c.byIds(d.getAttribute("aria-labelledby"));
    const res = {
      tag: d.tagName.toLowerCase(), roleAttr: d.getAttribute("role"), role: c.role(d),
      ariaModal: d.getAttribute("aria-modal"),
      nativeModal: d.tagName === "DIALOG" && (() => { try { return d.matches(":modal"); } catch { return false; } })(),
      labelledby: d.getAttribute("aria-labelledby"), labelTargetsFound: lb.filter(Boolean).length, labelText: lb.filter(Boolean).map((n) => c.text(n)).join(" ").slice(0, 80),
      ariaLabel: d.getAttribute("aria-label"),
      activeInside: !!active && (active === d || d.contains(active)),
      tabbables: c.tabbables(d).length,
      outside: { branches: 0, inert: 0, ariaHidden: 0, live: 0, exposed: [] },
    };
    const rendered = (n) => c.visible(n) && (c.text(n).length > 0 || !!n.querySelector("img, svg, input, button, a[href]"));
    for (let node = d; node && node !== document.documentElement; node = node.parentElement) {
      const parent = node.parentElement;
      if (!parent) break;
      for (const sib of parent.children) {
        if (sib === node || /^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT|TITLE|HEAD)$/.test(sib.tagName)) continue;
        if (!rendered(sib)) continue;
        res.outside.branches++;
        if (sib.inert || sib.hasAttribute("inert")) res.outside.inert++;
        else if (sib.getAttribute("aria-hidden") === "true") res.outside.ariaHidden++;
        else if (sib.hasAttribute("aria-live") || /^(status|alert|log)$/.test(sib.getAttribute("role") || "")) res.outside.live++;
        else if (res.outside.exposed.length < 4) res.outside.exposed.push(c.desc(sib).slice(0, 70));
        else res.outside.exposed.push("");
      }
    }
    return res;
  });
  f.dialog = info;
  f.popupHtml = await dlg.evaluate((d) => window.__clb.html(d, 20000));
  if (ctx.onOpen) await ctx.onOpen(dlg);

  // Tab and Shift+Tab: focus must never land on an element outside the dialog.
  const n = Math.min(Math.max(info.tabbables, 1) + 2, 12);
  const where = () => dlg.evaluate((d) => { const c = window.__clb; const a = c.deepActive(); if (!a || a === document.body || a === document.documentElement) return "body"; return a === d || d.contains(a) ? "inside" : "outside: " + c.desc(a); });
  const escaped = [];
  let bodyStops = 0;
  for (const back of [false, true]) {
    for (let i = 0; i < n; i++) {
      await ctx.tab(back);
      const w = await where();
      if (w === "body") bodyStops++;
      else if (w !== "inside") escaped.push(`${back ? "Shift+Tab" : "Tab"} press ${i + 1}: ${w.slice(9)}`);
    }
  }
  f.tabPressesEachWay = n;
  f.tabBodyStops = bodyStops;
  f.tabEscapes = escaped;

  await ctx.press("Escape");
  const closed = await waitHidden(dlg, 3000);
  f.closedWithEscape = closed;
  let exit = closed ? "Escape" : null;
  if (closed) {
    await sleep(350);
    f.focusAfterClose = await settle(page);
    f.focusReturned = await trigger.evaluate((e) => window.__clb.deepActive() === e);
  } else {
    // Escape did not close it: look for any control in the dialog that closes it from the keyboard.
    for (let i = 0; i < Math.max(info.tabbables, 1) + 1 && !exit; i++) {
      await ctx.tab(false);
      const onButton = await dlg.evaluate((d) => { const a = window.__clb.deepActive(); return !!a && d.contains(a) && window.__clb.role(a) === "button"; });
      if (!onButton) continue;
      await ctx.press("Enter");
      if (await waitHidden(dlg, 1500)) exit = "a button inside the dialog";
    }
    f.exitWithoutEscape = exit;
  }

  // The other activation key.
  if (openKey === "Enter" && !(await isShown(dlg))) {
    const second = await openWith(ctx, trigger, "Space", sel);
    f.openedWithSpace = second.opened;
    if (second.dlg) { await sleep(300); await ctx.press("Escape"); await waitHidden(second.dlg, 3000); }
  }

  ctx.pass("dialog.open-keyboard", `Opened with ${openKey}.`);
  if (f.openedWithEnter && f.openedWithSpace) ctx.pass("dialog.open-enter-space");
  else if (f.openedWithSpace === undefined) ctx.cnt("dialog.open-enter-space", "The dialog could not be closed after the first open, so the second key was not tried.");
  else ctx.fail("dialog.open-enter-space", `Enter opened the dialog: ${yn(f.openedWithEnter)}. Space opened it: ${yn(f.openedWithSpace)}.`);
  ctx.set("dialog.focus-in", info.activeInside, `After the dialog opened, focus was on ${f.focusAfterOpen}, outside the dialog.`);
  ctx.set("dialog.tab-contained", escaped.length === 0, `Focus left the dialog: ${escaped.slice(0, 2).join("; ")}.`);
  ctx.set("dialog.escape-closes", closed, "The dialog was still shown 3 seconds after Escape.");
  if (exit) ctx.pass("dialog.keyboard-exit", `Closed with ${exit}.`);
  else ctx.fail("dialog.keyboard-exit", "Neither Escape nor Enter on any button inside the dialog closed it.");
  if (closed) ctx.set("dialog.focus-returns", f.focusReturned, `After Escape, focus was on ${f.focusAfterClose}, not the trigger.`);
  else ctx.cnt("dialog.focus-returns", "Escape did not close the dialog, so focus return after Escape was not observed.");
  ctx.set("dialog.role", info.role === "dialog" || info.role === "alertdialog", `The container's role was "${info.role || "none"}".`);
  ctx.set("dialog.name", (info.labelTargetsFound > 0 && info.labelText.length > 0) || !!(info.ariaLabel && info.ariaLabel.trim()), info.labelledby ? `aria-labelledby="${info.labelledby}" did not point at an element with text.` : "The dialog had no aria-labelledby and no aria-label.");
  const o = info.outside;
  const outsideHidden = o.branches > 0 && o.exposed.length === 0;
  ctx.set("dialog.modal-state", info.ariaModal === "true" || info.nativeModal || outsideHidden, `aria-modal was ${info.ariaModal === null ? "absent" : `"${info.ariaModal}"`}, and ${o.exposed.length} of ${o.branches} content branches outside the dialog had neither inert nor aria-hidden="true".`);
}
