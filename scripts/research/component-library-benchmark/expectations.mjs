/**
 * The expectations, written down before testing. Each check has one basis:
 *   "WCAG": the check is tied to a WCAG 2.2 Level A success criterion. Whether an application
 *           fails that criterion depends on whether the same information or function is available
 *           to keyboard and assistive technology users in another way, so a failed check here is
 *           an observation about one demo, not a conformance finding.
 *   "APG":  the keyboard interaction or the roles, states and properties that the WAI-ARIA
 *           Authoring Practices Guide (APG) describes for the pattern. The APG is an informative
 *           resource, not a requirement. Keys the APG marks "(Optional)", or asks for only in
 *           some designs, are not tested.
 * Sources were opened on 27 December 2026 (UTC). `source` is the page the expectation was taken from.
 */
const APG = "https://www.w3.org/WAI/ARIA/apg/patterns/";
const WCAG = "https://www.w3.org/TR/WCAG22/";
const SC = {
  "2.1.1": { sc: "2.1.1", name: "Keyboard", level: "A", url: WCAG + "#keyboard" },
  "2.1.2": { sc: "2.1.2", name: "No Keyboard Trap", level: "A", url: WCAG + "#no-keyboard-trap" },
  "4.1.2": { sc: "4.1.2", name: "Name, Role, Value", level: "A", url: WCAG + "#name-role-value" },
  "1.4.13": { sc: "1.4.13", name: "Content on Hover or Focus", level: "AA", url: WCAG + "#content-on-hover-or-focus" },
};
const wcag = (n) => ({ basis: "WCAG", criterion: SC[n], source: SC[n].url });
const apg = (page) => ({ basis: "APG", criterion: null, source: APG + page + "/" });

export const PATTERNS = [
  { id: "dialog", name: "Modal dialog", apg: APG + "dialog-modal/", apgName: "Dialog (Modal) Pattern", alsoFrom: { name: "Button Pattern", url: APG + "button/", for: "the check that both Enter and Space open the dialog" } },
  { id: "menu", name: "Menu button", apg: APG + "menu-button/", apgName: "Menu Button Pattern", alsoFrom: { name: "Menu and Menubar Pattern", url: APG + "menubar/", for: "the keys and roles of the open menu" } },
  { id: "combobox", name: "Combobox", apg: APG + "combobox/", apgName: "Combobox Pattern (editable, list autocomplete, listbox popup)" },
  { id: "tabs", name: "Tabs", apg: APG + "tabs/", apgName: "Tabs Pattern" },
  { id: "accordion", name: "Accordion", apg: APG + "accordion/", apgName: "Accordion Pattern" },
  { id: "tooltip", name: "Tooltip", apg: APG + "tooltip/", apgName: "Tooltip Pattern (marked by the APG as work in progress, without task force consensus)" },
];

export const CHECKS = [
  // Modal dialog
  { id: "dialog.open-keyboard", pattern: "dialog", label: "Opens from the keyboard", expectation: "With focus on the trigger, Enter or Space opens the dialog.", ...wcag("2.1.1") },
  { id: "dialog.open-enter-space", pattern: "dialog", label: "Enter and Space both open it", expectation: "Enter opens the dialog, and so does Space.", ...apg("button"), note: "From the APG Button Pattern, which lists Space and Enter as two keys that each activate a button." },
  { id: "dialog.focus-in", pattern: "dialog", label: "Focus moves into the dialog", expectation: "When the dialog opens, focus is on the dialog or an element inside it.", ...apg("dialog-modal") },
  { id: "dialog.tab-contained", pattern: "dialog", label: "Tab stays inside", expectation: "Tab and Shift+Tab, pressed more times than the dialog has focusable elements, never move focus to an element outside the dialog.", ...apg("dialog-modal") },
  { id: "dialog.escape-closes", pattern: "dialog", label: "Escape closes it", expectation: "Escape closes the dialog.", ...apg("dialog-modal") },
  { id: "dialog.keyboard-exit", pattern: "dialog", label: "Can be left with the keyboard", expectation: "The dialog can be closed with the keyboard, with Escape or with a button inside it.", ...wcag("2.1.2") },
  { id: "dialog.focus-returns", pattern: "dialog", label: "Focus returns to the trigger", expectation: "After Escape closes the dialog, focus is on the element that opened it.", ...apg("dialog-modal") },
  { id: "dialog.role", pattern: "dialog", label: "Role is dialog", expectation: "The container has the role dialog or alertdialog (or is a native dialog element).", ...apg("dialog-modal") },
  { id: "dialog.name", pattern: "dialog", label: "Has an accessible name", expectation: "The dialog is named with aria-labelledby that points at text, or with aria-label.", ...apg("dialog-modal") },
  { id: "dialog.modal-state", pattern: "dialog", label: "Modal state is exposed", expectation: 'Any one of these counts: aria-modal="true" on the dialog, a native dialog element opened as modal, or inert or aria-hidden="true" on every content branch outside the dialog.', ...apg("dialog-modal"), note: "The APG asks for aria-modal and describes aria-hidden on outside content as the older technique. A demo that sets aria-modal passes even where some outside content carries neither inert nor aria-hidden." },
  // Menu button
  { id: "menu.open-keyboard", pattern: "menu", label: "Opens from the keyboard", expectation: "With focus on the button, Enter or Space opens the menu.", ...wcag("2.1.1") },
  { id: "menu.enter-first-item", pattern: "menu", label: "Enter opens, first item active", expectation: "Enter opens the menu and makes the first item active, by DOM focus or aria-activedescendant.", ...apg("menu-button") },
  { id: "menu.space-first-item", pattern: "menu", label: "Space opens, first item active", expectation: "Space opens the menu and makes the first item active, by DOM focus or aria-activedescendant.", ...apg("menu-button") },
  { id: "menu.arrow-down", pattern: "menu", label: "Down Arrow moves to the next item", expectation: "In the open menu, Down Arrow makes the next item active.", ...apg("menubar") },
  { id: "menu.arrow-up", pattern: "menu", label: "Up Arrow moves to the previous item", expectation: "In the open menu, Up Arrow makes the previous item active.", ...apg("menubar") },
  { id: "menu.escape", pattern: "menu", label: "Escape closes, focus returns", expectation: "Escape closes the menu and returns focus to the button.", ...apg("menubar") },
  { id: "menu.keyboard-exit", pattern: "menu", label: "Can be left with the keyboard", expectation: "Focus can be moved out of the open menu with Escape or Tab.", ...wcag("2.1.2") },
  { id: "menu.roles", pattern: "menu", label: "Roles menu and menuitem", expectation: "The popup has the role menu and contains items with the role menuitem, menuitemcheckbox or menuitemradio.", ...apg("menubar") },
  { id: "menu.haspopup", pattern: "menu", label: "aria-haspopup on the button", expectation: 'The button has aria-haspopup set to "menu" or "true".', ...apg("menu-button") },
  { id: "menu.expanded", pattern: "menu", label: "aria-expanded on the button", expectation: 'The button has aria-expanded="true" while the menu is shown and aria-expanded="false" while it is hidden.', ...apg("menu-button") },
  // Combobox
  { id: "combobox.role", pattern: "combobox", label: "Role is combobox", expectation: "The text input has the role combobox.", ...apg("combobox") },
  { id: "combobox.expanded", pattern: "combobox", label: "aria-expanded follows the list", expectation: 'The input has aria-expanded="true" while the list is shown, and "false" or no value while it is hidden.', ...wcag("4.1.2") },
  { id: "combobox.controls", pattern: "combobox", label: "aria-controls names the list", expectation: "While the list is shown, the input's aria-controls refers to the displayed popup element.", ...apg("combobox") },
  { id: "combobox.popup-roles", pattern: "combobox", label: "Roles listbox and option", expectation: "The popup has the role listbox (or grid, tree or dialog), and a listbox contains elements with the role option.", ...apg("combobox") },
  { id: "combobox.arrow-down", pattern: "combobox", label: "Down Arrow reaches an option", expectation: "From the input, Down Arrow opens the list if needed and makes an option active. Two presses are allowed, and a character is typed first only when the list does not open without one.", ...apg("combobox"), note: "The APG describes one press. A second press is accepted because some implementations open the list on the first." },
  { id: "combobox.active-option", pattern: "combobox", label: "Active option is exposed", expectation: "The active option is exposed through aria-activedescendant on the input (or DOM focus) and has the role option.", ...apg("combobox") },
  { id: "combobox.enter-accepts", pattern: "combobox", label: "Enter accepts the option", expectation: "Enter on the active option closes the list and puts exactly the option's text in the input.", ...apg("combobox") },
  { id: "combobox.escape", pattern: "combobox", label: "Escape closes the list", expectation: "Escape closes the list, and focus stays on the input.", ...apg("combobox") },
  // Tabs
  { id: "tabs.roles", pattern: "tabs", label: "Roles tablist, tab, tabpanel", expectation: "A tablist contains the tabs, and the displayed panel has the role tabpanel.", ...apg("tabs") },
  { id: "tabs.selected-state", pattern: "tabs", label: "aria-selected follows the active tab", expectation: 'Exactly one tab has aria-selected="true", and it moves when another tab is activated.', ...wcag("4.1.2") },
  { id: "tabs.controls", pattern: "tabs", label: "aria-controls names the panel", expectation: "The selected tab's aria-controls refers to the displayed tab panel.", ...apg("tabs") },
  { id: "tabs.panel-labelled", pattern: "tabs", label: "Panel is labelled by its tab", expectation: "The displayed tab panel's aria-labelledby refers to the selected tab.", ...apg("tabs") },
  { id: "tabs.arrow-next", pattern: "tabs", label: "Right Arrow moves to the next tab", expectation: "Right Arrow (Down Arrow in a vertical tab list) moves focus to the next tab.", ...apg("tabs") },
  { id: "tabs.arrow-previous", pattern: "tabs", label: "Left Arrow moves to the previous tab", expectation: "Left Arrow (Up Arrow in a vertical tab list) moves focus to the previous tab.", ...apg("tabs") },
  { id: "tabs.wrap", pattern: "tabs", label: "Arrow keys wrap", expectation: "Left Arrow on the first tab moves focus to the last tab, and Right Arrow on the last tab moves it to the first.", ...apg("tabs") },
  { id: "tabs.keyboard-activate", pattern: "tabs", label: "A tab can be activated by keyboard", expectation: "A tab reached with the arrow keys is activated on focus, or with Enter or Space.", ...wcag("2.1.1") },
  { id: "tabs.single-tab-stop", pattern: "tabs", label: "Tab leaves the tab list", expectation: "Tab from the selected tab does not move focus to another tab in the same list.", ...apg("tabs") },
  { id: "tabs.tab-to-panel", pattern: "tabs", label: "Tab moves into the panel", expectation: "Tab from the selected tab moves focus to the tab panel or to a focusable element inside it.", ...apg("tabs"), note: 'The APG says Tab moves to the next element outside the tab list, "which is the tabpanel unless the first element containing meaningful content inside the tabpanel is focusable". What makes that happen for a panel of plain text is a recommendation in the pattern\'s note: such a panel "should set tabindex="0" to include it in the tab sequence of the page".' },
  // Accordion
  { id: "accordion.keyboard-toggle", pattern: "accordion", label: "Expands from the keyboard", expectation: "Enter or Space on a collapsed header expands its panel. The APG lists the two keys as one item, so either one is enough. Both were pressed and both are recorded.", ...wcag("2.1.1") },
  { id: "accordion.expanded-state", pattern: "accordion", label: "aria-expanded follows the panel", expectation: "Each header control has aria-expanded, and its value matches whether the panel is shown, before and after toggling.", ...wcag("4.1.2"), note: "Native details and summary elements expose this state without the attribute and are accepted." },
  { id: "accordion.controls", pattern: "accordion", label: "aria-controls names the panel", expectation: "An expanded header's aria-controls matches the id of its panel element.", ...apg("accordion") },
  { id: "accordion.heading-button", pattern: "accordion", label: "Button inside a heading", expectation: "Each header control has the button role and sits inside a heading element (h1 to h6, or role heading).", ...apg("accordion") },
  // Tooltip
  { id: "tooltip.focus-shows", pattern: "tooltip", label: "Appears on keyboard focus", expectation: "The tooltip appears within 3 seconds of the trigger receiving focus from the Tab key.", ...wcag("2.1.1"), note: 'The text of 2.1.1 does not mention hover or focus. The link is W3C\'s informative material: Understanding 1.4.13 says "Content which can be triggered via pointer hover should also be able to be triggered by keyboard focus. Refer to Success Criterion 2.1.1 Keyboard", and failure technique F54 covers "using only pointing-device-specific event handlers (including gesture) for a function". Understanding 2.1.1 adds that the requirement is "a way for keyboard interface users to perform the same, or comparable, actions". So a hover-only tooltip fails 2.1.1 in an application only where its content is not available to keyboard users another way.', references: [{ label: "Understanding 1.4.13, Additional Notes", url: "https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html" }, { label: "Failure technique F54", url: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F54" }, { label: "Understanding 2.1.1", url: "https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html" }] },
  { id: "tooltip.escape-dismisses", pattern: "tooltip", label: "Escape dismisses it", expectation: "The tooltip stays shown for 1.5 seconds while the trigger has focus, then Escape hides it within 1 second and focus stays on the trigger.", ...apg("tooltip"), related: { ...SC["1.4.13"], note: "WCAG 1.4.13 requires a way to dismiss the content without moving focus only when the content can obscure or replace other content, so this check is recorded against the APG." } },
  { id: "tooltip.role", pattern: "tooltip", label: "Role is tooltip", expectation: "The tooltip element has the role tooltip.", ...apg("tooltip") },
  { id: "tooltip.reference", pattern: "tooltip", label: "Trigger references the tooltip", expectation: "While the tooltip is shown, the trigger's aria-describedby (or aria-labelledby) includes the tooltip element's id.", ...apg("tooltip"), note: "The APG names aria-describedby. aria-labelledby is accepted for a trigger whose only name is the tooltip." },
];

/** Keys in the APG pattern pages that were not tested, with the reason the pattern gives. */
export const NOT_TESTED_OPTIONAL = [
  { pattern: "menu", keys: "Down Arrow and Up Arrow on the closed button, Space on a menu item and type-ahead, which the APG marks optional; and Home and End, which it asks for only where the arrow keys do not wrap" },
  { pattern: "combobox", keys: "Up Arrow from the input, Alt+Down Arrow, Alt+Up Arrow, and Home and End in the list, all marked optional" },
  { pattern: "tabs", keys: "Home, End and Delete, all marked optional" },
];
