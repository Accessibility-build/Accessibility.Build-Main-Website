// Writes targets.json. Kept as a script so the selector choices sit next to the reason for each.
import fs from "node:fs/promises";
import path from "node:path";
import { HERE } from "./lib.mjs";

const libraries = [
  { id: "ark-ui", name: "Ark UI", npm: "@ark-ui/react", docs: "https://ark-ui.com/docs/components/" },
  { id: "base-ui", name: "Base UI", npm: "@base-ui/react", docs: "https://base-ui.com/react/components/" },
  { id: "chakra", name: "Chakra UI", npm: "@chakra-ui/react", docs: "https://chakra-ui.com/docs/components/" },
  { id: "headless-ui", name: "Headless UI", npm: "@headlessui/react", docs: "https://headlessui.com/" },
  { id: "mantine", name: "Mantine", npm: "@mantine/core", docs: "https://mantine.dev/core/" },
  { id: "mui", name: "MUI (Material UI)", npm: "@mui/material", docs: "https://mui.com/material-ui/" },
  { id: "radix", name: "Radix Primitives", npm: "radix-ui", docs: "https://www.radix-ui.com/primitives/docs/components/" },
  { id: "react-aria", name: "React Aria Components", npm: "react-aria-components", docs: "https://react-aria.adobe.com/" },
];
const T = [];
const add = (library, pattern, component, url, rest = {}) => T.push({ library, pattern, component, url, ...rest });
const none = (library, pattern, note) => T.push({ library, pattern, status: "no such component", note });

// Ark UI: the page opens with a preview that has no code. The first example with code is the first
// .example-preview-scope, directly under the "Examples" heading.
const ark = (p, c, slug, rest) => add("ark-ui", p, c, `https://ark-ui.com/docs/components/${slug}`, { scope: ".example-preview-scope", scopeNote: "First example under the Examples heading. The preview at the top of the page has no code to copy, so it was skipped", ...rest });
ark("dialog", "Dialog", "dialog"); ark("menu", "Menu", "menu"); ark("combobox", "Combobox", "combobox", { typeChar: "r" }); ark("tabs", "Tabs", "tabs"); ark("accordion", "Accordion", "accordion"); ark("tooltip", "Tooltip", "tooltip");

// Base UI: the demo at the top of each page.
const base = (p, c, slug, rest) => add("base-ui", p, c, `https://base-ui.com/react/components/${slug}`, { scope: "figure.DemoPlaygroundInner", scopeNote: "Demo at the top of the page", ...rest });
base("dialog", "Dialog", "dialog"); base("menu", "Menu", "menu"); base("combobox", "Combobox", "combobox", { typeChar: "a" }); base("tabs", "Tabs", "tabs"); base("accordion", "Accordion", "accordion"); base("tooltip", "Tooltip", "tooltip", { popup: '[role="tooltip"], [class*="css-modules_Popup"]', popupNote: "The popup has no tooltip role, so it is found by the demo's own Popup class" });

// Chakra UI: the Preview panel of the first example.
const chakra = (p, c, slug, rest) => add("chakra", p, c, `https://chakra-ui.com/docs/components/${slug}`, { scope: '.example-tabs [data-part="content"]', scopeNote: "Preview panel of the first example on the page", ...rest });
chakra("dialog", "Dialog", "dialog"); chakra("menu", "Menu", "menu"); chakra("combobox", "Combobox", "combobox", { typeChar: "r" }); chakra("tabs", "Tabs", "tabs"); chakra("accordion", "Accordion", "accordion"); chakra("tooltip", "Tooltip", "tooltip");

// Headless UI: each page embeds its first example as a frame, and the frame's own document is loaded
// directly so the frame boundary cannot affect focus. The Menu and Combobox examples start open
// (the documentation passes the library's internal __demoMode prop, seen in the example bundle on
// 27 December 2026). One Escape closes them, after which they are tested like every other demo.
// The Dialog example keeps the switch on: in a trial run on 27 December 2026, after being closed and
// reopened it had no aria-modal, left focus on the trigger and let Tab reach the page behind. The
// code shown to readers does not have the prop, so that demo is not tested.
const hl = (p, c, slug, rest) => add("headless-ui", p, c, `https://headlessui.com/react/${slug}`, { testUrl: `https://headlessui.com/examples/react-${slug}`, scope: "body", scopeNote: "The first example on the page, loaded as its own document (the page embeds it in a frame)", ...rest });
T.push({ library: "headless-ui", pattern: "dialog", component: "Dialog", url: "https://headlessui.com/react/dialog", status: "could not test", note: "The documentation renders this example with an internal __demoMode prop that is not in the code shown to readers. In a trial run on 27 December 2026 the example, once closed and reopened, had no aria-modal, left focus on the trigger and let Tab reach the page behind it. That is the switch at work and not what the copied code does, so the demo was not tested." });
hl("menu", "Menu (Dropdown Menu)", "menu", { startsOpen: true, startNote: "The example starts open under the documentation's internal demo switch. Escape was pressed once to close it before the checks began." });
hl("combobox", "Combobox", "combobox", { startsOpen: true, typeChar: "a", startNote: "The example starts open under the documentation's internal demo switch. Focus was placed on the input and Escape was pressed once to close the list before the checks began." });
hl("tabs", "Tabs", "tabs");
none("headless-ui", "accordion", "The documentation lists Disclosure, a single show and hide control that it describes as a foundation for accordion panels, and no accordion component.");
none("headless-ui", "tooltip", "The documentation lists no tooltip component.");

// Mantine: the first demo preview in the page body. Autocomplete is the text input with suggestions.
const mantine = (p, c, slug, rest) => add("mantine", p, c, `https://mantine.dev/core/${slug}/`, { scope: "main div[data-with-padding]", scopeNote: "First demo preview on the page", ...rest });
mantine("dialog", "Modal", "modal", { choice: "Mantine also has a component named Dialog, which its documentation describes as a simplified Modal without a focus trap or overlay. Modal is its modal dialog." });
mantine("menu", "Menu", "menu");
mantine("combobox", "Autocomplete", "autocomplete", { typeChar: "r", choice: "Mantine's Combobox is a set of primitives for building custom inputs, and its first demo is a select-only button. Autocomplete is its text input with a list of suggestions." }); mantine("tabs", "Tabs", "tabs"); mantine("accordion", "Accordion", "accordion"); mantine("tooltip", "Tooltip", "tooltip");

// MUI: the first demo on the page. The demo container starts with a hidden helper button the
// documentation adds (tabindex -1), so triggers skip it. The cookie notice is declined first.
const mui = (p, c, slug, rest) => add("mui", p, c, `https://mui.com/material-ui/react-${slug}/`, { scope: 'div[id^="demo-"]', scopeNote: "First demo on the page", consentButton: "Essential only", trigger: p === "dialog" || p === "menu" || p === "tooltip" ? 'button:not([tabindex="-1"])' : undefined, ...rest });
mui("dialog", "Dialog", "dialog"); mui("menu", "Menu", "menu"); mui("combobox", "Autocomplete", "autocomplete", { typeChar: "t", choice: "MUI has no component named Combobox. Its documentation describes Autocomplete as a text input enhanced by a panel of suggested options." }); mui("tabs", "Tabs", "tabs"); mui("accordion", "Accordion", "accordion"); mui("tooltip", "Tooltip", "tooltip");

// Radix Primitives: the demo at the top of each page.
const radix = (p, c, slug, rest) => add("radix", p, c, `https://www.radix-ui.com/primitives/docs/components/${slug}`, { scope: 'div.rt-Flex[data-search-exclude="true"][data-is-root-theme="false"]', scopeNote: "Demo at the top of the page", ...rest });
radix("dialog", "Dialog", "dialog"); radix("menu", "Dropdown Menu", "dropdown-menu");
none("radix", "combobox", "The documentation lists Select and no combobox or autocomplete component.");
radix("tabs", "Tabs", "tabs"); radix("accordion", "Accordion", "accordion"); radix("tooltip", "Tooltip", "tooltip");

// React Aria Components: the first example on the page. For the three popups the scope is the
// trigger's parent element. Modal is the documentation page for modal dialogs; DisclosureGroup is
// the component the documentation describes as an accordion.
const rac = (p, c, slug, rest) => add("react-aria", p, c, `https://react-aria.adobe.com/${slug}`, { scopeNote: "First example on the page", ...rest });
rac("dialog", "Modal with Dialog", "Modal", { trigger: "main button.react-aria-Button", scopeFromTrigger: 1, choice: "The documentation has no page at /Dialog (it returned 404 on the test date). Modal is the page whose first example opens a modal dialog." });
rac("menu", "Menu", "Menu", { trigger: "main button.react-aria-Button", scopeFromTrigger: 1 });
rac("combobox", "ComboBox", "ComboBox", { scope: "main .react-aria-ComboBox", typeChar: "a" });
rac("tabs", "Tabs", "Tabs", { scope: "main .react-aria-Tabs" });
rac("accordion", "DisclosureGroup", "DisclosureGroup", { scope: "main .react-aria-DisclosureGroup", choice: "The documentation describes DisclosureGroup as a grouping of related disclosures, sometimes called an accordion." });
rac("tooltip", "Tooltip", "Tooltip", { trigger: "main button.react-aria-Button", scopeFromTrigger: 1 });

const order = ["dialog", "menu", "combobox", "tabs", "accordion", "tooltip"];
T.sort((a, b) => a.library.localeCompare(b.library) || order.indexOf(a.pattern) - order.indexOf(b.pattern));
await fs.writeFile(path.join(HERE, "targets.json"), JSON.stringify({ libraries, targets: T.map((t) => JSON.parse(JSON.stringify(t))) }, null, 2) + "\n");
console.log(`${T.length} rows, ${T.filter((t) => !t.status).length} to test`);
