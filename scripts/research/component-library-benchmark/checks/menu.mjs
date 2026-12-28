/** Menu button checks. Expectations and their sources are in expectations.mjs. */
import { sleep, waitFresh, findUnroledPopup, anyShown, isShown, waitHidden, settle, focusEl } from "../lib.mjs";

const MENU = '[role="menu"]';
export const POPUP = MENU;
const IDS = ["menu.open-keyboard", "menu.enter-first-item", "menu.space-first-item", "menu.arrow-down", "menu.arrow-up", "menu.escape", "menu.keyboard-exit", "menu.roles", "menu.haspopup", "menu.expanded"];

/** Items of this menu (not of nested menus), and which one is active by DOM focus or aria-activedescendant. */
const readMenu = (menu) => menu.evaluate((m) => {
  const c = window.__clb;
  const items = [...m.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')].filter((i) => i.closest('[role="menu"]') === m && c.visible(i));
  const a = c.deepActive();
  let activeEl = null, via = null;
  if (a && items.includes(a)) { activeEl = a; via = "focus"; }
  else if (a && a.getAttribute("aria-activedescendant")) { const d = document.getElementById(a.getAttribute("aria-activedescendant")); if (d && items.includes(d)) { activeEl = d; via = "aria-activedescendant"; } }
  const disabled = (i) => i.getAttribute("aria-disabled") === "true" || i.hasAttribute("disabled") || i.hasAttribute("data-disabled");
  const lb = c.byIds(m.getAttribute("aria-labelledby")).filter(Boolean);
  return {
    role: m.getAttribute("role"), count: items.length, roles: [...new Set(items.map((i) => i.getAttribute("role")))],
    otherChildren: [...m.querySelectorAll("button, a[href], [tabindex]")].filter((e) => c.visible(e) && !items.includes(e) && !e.closest('[role^="menuitem"]') && e.closest('[role="menu"]') === m && e.getAttribute("role") !== "group").length,
    active: activeEl ? items.indexOf(activeEl) : -1, via, activeName: activeEl ? c.name(activeEl).slice(0, 40) : null,
    firstEnabled: items.findIndex((i) => !disabled(i)), enabled: items.map((i) => !disabled(i)),
    focusInMenu: !!a && (a === m || m.contains(a)), focus: c.desc(a),
    labelledby: m.getAttribute("aria-labelledby"), labelFound: lb.length, ariaLabel: m.getAttribute("aria-label"),
  };
});
const nextEnabled = (enabled, from, step) => { for (let i = from + step; i >= 0 && i < enabled.length; i += step) if (enabled[i]) return i; return -1; };
const btnAttrs = (trigger) => trigger.evaluate((e) => window.__clb.attrs(e, ["aria-haspopup", "aria-expanded", "aria-controls", "role"]));

async function openWith(ctx, trigger, key, sel) {
  const { page } = ctx;
  if (!(await focusEl(page, trigger))) return { opened: false };
  await page.evaluate((s) => { window.__clb.snapshot(s); window.__clb.markAll(); }, sel);
  await ctx.press(key);
  let menu = await waitFresh(page, sel, 3000);
  // No element with role="menu" appeared: look for the popup another way (see lib.mjs).
  if (!menu) { menu = await findUnroledPopup(page, trigger, 80, 40); if (menu) ctx.facts.foundWithoutRole = true; }
  if (!menu) return { opened: false };
  await sleep(400);
  await settle(page);
  return { opened: true, menu, state: await readMenu(menu) };
}

export async function run(ctx, trigger) {
  const { page, t } = ctx;
  const sel = t.popup || MENU;
  const f = ctx.facts;

  // A demo listed in targets.json as starting open is closed with one Escape first, so that every
  // check begins at the closed button like the other demos.
  if (t.startsOpen) {
    const initial = await anyShown(page, sel);
    f.initiallyOpen = !!initial;
    if (initial) {
      ctx.note("The menu was open when the page loaded. Escape was pressed once to close it before the checks began.");
      await ctx.press("Escape");
      if (!(await waitHidden(initial, 3000))) { for (const id of IDS) ctx.cnt(id, "The demo's menu was open at load and did not close with Escape, so the test could not start from the button."); return; }
      await sleep(500);
    }
  }
  f.closedAttrs = await btnAttrs(trigger);
  const enter = await openWith(ctx, trigger, "Enter", sel);
  f.openedWithEnter = enter.opened;
  f.enterState = enter.state ?? null;
  let menu = enter.menu ?? null;
  let escapeClosed = null;

  if (menu) {
    f.openAttrs = await btnAttrs(trigger);
    f.popupHtml = await menu.evaluate((m) => window.__clb.html(m, 20000));
    f.controlsResolves = await trigger.evaluate((e, m) => { const id = e.getAttribute("aria-controls"); return id ? document.getElementById(id) === m || !!document.getElementById(id)?.contains(m) || !!m.contains(document.getElementById(id)) : null; }, menu);
    if (ctx.onOpen) await ctx.onOpen(menu);
    const s0 = enter.state;
    await ctx.press("ArrowDown");
    const s1 = await readMenu(menu);
    await ctx.press("ArrowDown");
    const s2 = await readMenu(menu);
    await ctx.press("ArrowUp");
    const s3 = await readMenu(menu);
    f.arrows = { start: s0.active, afterDown: s1.active, afterSecondDown: s2.active, afterUp: s3.active, names: [s0.activeName, s1.activeName, s2.activeName, s3.activeName] };
    await ctx.press("Escape");
    escapeClosed = await waitHidden(menu, 3000);
    f.closedWithEscape = escapeClosed;
    if (escapeClosed) {
      await sleep(300);
      f.focusAfterEscape = await settle(page);
      f.focusReturned = await trigger.evaluate((e) => window.__clb.deepActive() === e);
      f.closedAgainAttrs = await btnAttrs(trigger);
    } else {
      await ctx.tab(false);
      f.tabClosed = await waitHidden(menu, 1500);
      f.focusAfterTab = await settle(page);
      f.focusLeftMenuAfterTab = await menu.evaluate((m) => { const a = window.__clb.deepActive(); return !(a && (a === m || m.contains(a))); }).catch(() => true);
    }
  }

  let space = { opened: false };
  if (!menu || !(await isShown(menu))) {
    space = await openWith(ctx, trigger, "Space", sel);
    f.openedWithSpace = space.opened;
    f.spaceState = space.state ?? null;
    if (space.menu) {
      if (!menu) {
        menu = space.menu;
        f.openAttrs = await btnAttrs(trigger);
        f.popupHtml = await menu.evaluate((m) => window.__clb.html(m, 20000));
        if (ctx.onOpen) await ctx.onOpen(menu);
      }
      await ctx.press("Escape");
      const c2 = await waitHidden(space.menu, 3000);
      if (escapeClosed === null) { escapeClosed = c2; f.closedWithEscape = c2; if (c2) { await sleep(300); f.focusAfterEscape = await settle(page); f.focusReturned = await trigger.evaluate((e) => window.__clb.deepActive() === e); f.closedAgainAttrs = await btnAttrs(trigger); } }
    }
  }

  if (!enter.opened && !space.opened) {
    await page.evaluate((s) => { window.__clb.snapshot(s); window.__clb.markAll(); }, sel);
    await trigger.click({ timeout: 3000 }).catch(() => {});
    const byClick = (await waitFresh(page, sel, 3000)) || (await findUnroledPopup(page, trigger, 80, 40));
    f.openedWithClick = !!byClick;
    if (!byClick) { for (const id of IDS) ctx.cnt(id, 'No element with role="menu" appeared after Enter, Space or a mouse click on the button, so the demo could not be tested.'); return; }
    ctx.fail("menu.open-keyboard", "The menu opened with a mouse click but not with Enter or Space on the button.");
    for (const id of IDS.slice(1)) ctx.cnt(id, "The menu did not open from the keyboard, so the remaining checks were not run.");
    return;
  }

  ctx.pass("menu.open-keyboard", `Opened with ${enter.opened ? "Enter" : "Space"}.`);
  const firstItem = (st, key) => {
    if (!st) return ["fail", `${key} did not open the menu.`];
    if (st.count === 0) return ["could not test", "The popup contained no element with a menuitem role, so the active item could not be identified."];
    if (st.active >= 0 && (st.active === st.firstEnabled || st.active === 0)) return ["pass", ""];
    if (st.active >= 0) return ["fail", `After ${key}, the active item was item ${st.active + 1} ("${st.activeName}"), not the first.`];
    return ["fail", `After ${key}, the menu was open but no menu item was active; focus was on ${st.focus}.`];
  };
  const [eo, eobs] = firstItem(enter.opened ? enter.state : null, "Enter");
  ctx.checks["menu.enter-first-item"] = { outcome: eo, observation: eobs };
  if (f.openedWithSpace === undefined) ctx.cnt("menu.space-first-item", "The menu could not be closed after the first open, so Space was not tried.");
  else { const [so, sobs] = firstItem(space.opened ? space.state : null, "Space"); ctx.checks["menu.space-first-item"] = { outcome: so, observation: sobs }; }

  if (f.arrows && enter.state.count === 0) {
    ctx.cnt("menu.arrow-down", "The popup contained no element with a menuitem role, so the active item could not be identified.");
    ctx.cnt("menu.arrow-up", "The popup contained no element with a menuitem role, so the active item could not be identified.");
  } else if (f.arrows) {
    const en = enter.state.enabled;
    const a = f.arrows;
    const expectDown = a.start >= 0 ? nextEnabled(en, a.start, 1) : enter.state.firstEnabled;
    ctx.set("menu.arrow-down", a.afterDown === expectDown && a.afterDown >= 0, a.afterDown < 0 ? "After Down Arrow no menu item was active." : `Down Arrow moved from item ${a.start + 1} to item ${a.afterDown + 1}; item ${expectDown + 1} was expected.`);
    if (a.afterSecondDown >= 0 && a.afterSecondDown !== a.afterDown) ctx.set("menu.arrow-up", a.afterUp === a.afterDown, a.afterUp < 0 ? "After Up Arrow no menu item was active." : `Up Arrow moved from item ${a.afterSecondDown + 1} to item ${a.afterUp + 1}; item ${a.afterDown + 1} was expected.`);
    else ctx.cnt("menu.arrow-up", "A second Down Arrow did not move the active item, so there was no later item to move up from.");
  } else {
    ctx.cnt("menu.arrow-down", "Enter did not open the menu, so the arrow keys were not tried.");
    ctx.cnt("menu.arrow-up", "Enter did not open the menu, so the arrow keys were not tried.");
  }

  if (escapeClosed === null) { ctx.cnt("menu.escape", "Escape was not tried."); ctx.cnt("menu.keyboard-exit", "Escape was not tried."); }
  else if (escapeClosed) {
    ctx.set("menu.escape", f.focusReturned, `Escape closed the menu, and focus was then on ${f.focusAfterEscape}, not the button.`);
    ctx.pass("menu.keyboard-exit", "Closed with Escape.");
  } else {
    ctx.fail("menu.escape", "The menu was still shown 3 seconds after Escape.");
    if (f.tabClosed || f.focusLeftMenuAfterTab) ctx.pass("menu.keyboard-exit", "Escape did not close the menu; Tab moved focus out of it.");
    else ctx.fail("menu.keyboard-exit", "Neither Escape nor Tab moved focus out of the open menu.");
  }

  const st = enter.state ?? space.state;
  ctx.set("menu.roles", st.role === "menu" && st.count > 0, st.role !== "menu" ? `The popup's role attribute was ${st.role == null ? "absent" : `"${st.role}"`}, not "menu".` : 'The element with role="menu" contained no element with a menuitem role.');
  const hp = f.closedAttrs["aria-haspopup"] ?? f.openAttrs?.["aria-haspopup"];
  ctx.set("menu.haspopup", hp === "menu" || hp === "true", `aria-haspopup on the button was ${hp == null ? "absent" : `"${hp}"`}.`);
  const closedV = f.closedAttrs["aria-expanded"], openV = f.openAttrs?.["aria-expanded"];
  ctx.set("menu.expanded", openV === "true" && closedV === "false", `aria-expanded on the button was ${closedV == null ? "absent" : `"${closedV}"`} while the menu was closed and ${openV == null ? "absent" : `"${openV}"`} while it was open.`);
}
