/** Tooltip checks. Expectations and their sources are in expectations.mjs. */
import { sleep, waitFresh, isShown, waitHidden, settle, focusEl } from "../lib.mjs";

const TIP = '[role="tooltip"]';
export const POPUP = TIP;
const IDS = ["tooltip.focus-shows", "tooltip.escape-dismisses", "tooltip.role", "tooltip.reference"];
const attrs = (el) => el.evaluate((e) => window.__clb.attrs(e, ["aria-describedby", "aria-labelledby", "aria-label", "title", "aria-details"]));

/** The tooltip element: role=tooltip when shown, else whatever the trigger newly references by id. */
async function findTip(ctx, trigger, sel, timeout) {
  const { page } = ctx;
  const deadline = Date.now() + timeout;
  for (;;) {
    const byRole = await waitFresh(page, sel, 0);
    if (byRole) return { el: byRole, how: "role" };
    const h = await trigger.evaluateHandle((e) => {
      const c = window.__clb;
      for (const a of ["aria-describedby", "aria-labelledby", "aria-details"]) for (const n of c.byIds(e.getAttribute(a))) if (n && c.shown(n) && !e.contains(n)) return n;
      return null;
    });
    if (h.asElement()) return { el: h.asElement(), how: "reference" };
    if (Date.now() > deadline) return null;
    await sleep(100);
  }
}

export async function run(ctx, trigger) {
  const { page, t } = ctx;
  const sel = t.popup || TIP;
  const f = ctx.facts;
  f.before = await attrs(trigger);
  await page.evaluate((s) => window.__clb.snapshot(s), sel);
  // Move focus to the trigger with real key presses: place focus on it, step back, then Tab forward onto it.
  if (!(await focusEl(page, trigger))) { for (const id of IDS) ctx.cnt(id, "The tooltip trigger could not be focused."); return; }
  await sleep(300);
  await ctx.tab(true, 400);
  const away = await trigger.evaluate((e) => window.__clb.deepActive() !== e);
  await ctx.tab(false, 300);
  const onTrigger = await trigger.evaluate((e) => window.__clb.deepActive() === e);
  f.arrivedByTab = away && onTrigger;
  if (!onTrigger) { for (const id of IDS) ctx.cnt(id, `Tab did not bring focus back to the trigger (focus was on ${await settle(page)}), so keyboard focus could not be placed on it.`); return; }
  const tip = await findTip(ctx, trigger, sel, 3000);
  const readTip = (el) => el.evaluate((n, trig) => { const c = window.__clb; const has = (a) => !!n.id && (trig.getAttribute(a) || "").split(/\s+/).includes(n.id); return { role: n.getAttribute("role"), id: n.id || null, text: c.text(n).slice(0, 80), describedby: has("aria-describedby"), labelledby: has("aria-labelledby"), details: has("aria-details"), labelEqualsText: (trig.getAttribute("aria-label") || "").trim() !== "" && (trig.getAttribute("aria-label") || "").trim() === c.text(n) }; }, trigger);
  const roleAndReference = (tipFacts, d, how) => {
    ctx.set("tooltip.role", tipFacts.role === "tooltip", `${how}The tooltip element's role was ${tipFacts.role == null ? "absent" : `"${tipFacts.role}"`}.`);
    if (tipFacts.describedby) ctx.pass("tooltip.reference", `${how}Referenced with aria-describedby.`);
    else if (tipFacts.labelledby) ctx.pass("tooltip.reference", `${how}Referenced with aria-labelledby.`);
    else ctx.fail("tooltip.reference", `${how}While the tooltip was shown, the trigger had aria-describedby ${d["aria-describedby"] == null ? "absent" : `"${d["aria-describedby"]}"`} and aria-labelledby ${d["aria-labelledby"] == null ? "absent" : `"${d["aria-labelledby"]}"`}, neither naming the tooltip element${tipFacts.labelEqualsText ? "; its aria-label held the same text as the tooltip" : ""}.`);
  };
  if (!tip) {
    // Is there a tooltip at all? Hover separates "no tooltip in this demo" from "not shown on focus".
    await trigger.hover({ timeout: 3000 }).catch(() => {});
    const byHover = await findTip(ctx, trigger, sel, 3000);
    f.shownOnHover = !!byHover;
    if (!byHover) { for (const id of IDS) ctx.cnt(id, "No tooltip element was detected on keyboard focus or on hover, so the demo could not be tested."); return; }
    ctx.fail("tooltip.focus-shows", "A tooltip appeared on mouse hover but not within 3 seconds of the trigger receiving keyboard focus.");
    ctx.cnt("tooltip.escape-dismisses", "The tooltip did not appear on keyboard focus, so Escape could not be tested from the keyboard.");
    // Role and reference do not depend on how the tooltip was shown, so they are read on hover and marked as such.
    await sleep(250);
    f.readOnHover = true;
    f.during = await attrs(trigger);
    f.tip = await readTip(byHover.el);
    f.popupHtml = await byHover.el.evaluate((n) => window.__clb.html(n, 8000));
    if (ctx.onOpen) await ctx.onOpen(byHover.el);
    roleAndReference(f.tip, f.during, "");
    return;
  }
  await sleep(250);
  f.detectedBy = tip.how;
  f.during = await attrs(trigger);
  f.tip = await readTip(tip.el);
  f.popupHtml = await tip.el.evaluate((n) => window.__clb.html(n, 8000));
  if (ctx.onOpen) await ctx.onOpen(tip.el);
  // Escape must be what hides it. First the tooltip has to stay shown for 1.5 s with focus on the
  // trigger (so a tooltip on a timer is not counted), then Escape has to hide it within 1 s.
  await sleep(1500);
  const stayed = await isShown(tip.el);
  f.stayedBeforeEscape = stayed;
  let hidden = null, stillOn = null;
  if (stayed) {
    await ctx.press("Escape", 200);
    hidden = await waitHidden(tip.el, 1000);
    stillOn = await trigger.evaluate((e) => window.__clb.deepActive() === e);
  }
  f.escape = { hidden, focusOnTrigger: stillOn, focus: await settle(page) };

  ctx.pass("tooltip.focus-shows");
  if (!stayed) ctx.cnt("tooltip.escape-dismisses", "The tooltip hid by itself within 1.5 seconds while the trigger still had focus, so the effect of Escape could not be separated from a timer.");
  else ctx.set("tooltip.escape-dismisses", hidden && stillOn, !hidden ? "The tooltip was still shown 1 second after Escape." : `Escape hid the tooltip, and focus moved to ${f.escape.focus}.`);
  roleAndReference(f.tip, f.during, "");
}
