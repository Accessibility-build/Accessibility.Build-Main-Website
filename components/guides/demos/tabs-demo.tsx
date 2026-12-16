"use client"

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-tabs: the "Account settings" tab set from
 * section 2 with the key handler from section 5, against the styled buttons
 * that usually ship as tabs, run in a sandboxed frame.
 */
export function TabsDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Tabs, Built Two Ways"
      intro={
        <>
          <p>
            Here is one set of account settings twice. The first uses the{" "}
            <a href="#the-three-roles" className={demoLink}>
              three roles
            </a>{" "}
            and the{" "}
            <a href="#keyboard-model" className={demoLink}>
              keyboard model
            </a>{" "}
            from this guide. The second is a row of styled buttons that swap
            panels, which is how many tab sets ship. With a mouse you would
            struggle to tell them apart.
          </p>
          <p>
            The log beside each example records where focus actually went and
            which tab is selected.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Profile</strong>, the first tab.
        </>,
        <>
          Press <kbd>Right Arrow</kbd> twice. Does anything move?
        </>,
        <>
          Press <kbd>End</kbd>, then <kbd>Home</kbd>.
        </>,
        <>
          From <strong>Profile</strong>, press <kbd>Tab</kbd> and count the
          presses it takes to get past the other tabs.
        </>,
        <>
          Keep pressing <kbd>Tab</kbd>. Can you always see where focus is?
        </>,
      ]}
      versions={[
        {
          id: "aria-tabs",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>The ARIA tabs pattern with a roving <code>tabindex</code>.</strong>{" "}
              It starts with automatic activation. Change the setting above the
              example to feel the difference manual activation makes.
            </>
          ),
          stage: <AriaTabsStage />,
          keyboard: [
            <>
              The whole tab list is one Tab stop. Focus lands on the selected
              tab, and the next <kbd>Tab</kbd> goes to the panel.
            </>,
            <>
              <kbd>Right Arrow</kbd> and <kbd>Left Arrow</kbd> move between tabs
              and wrap at the ends. <kbd>Home</kbd> and <kbd>End</kbd> jump to
              the first and last.
            </>,
            <>
              With manual activation the arrows only move focus. The panel waits
              for <kbd>Enter</kbd> or <kbd>Space</kbd>.
            </>,
            <>
              Every panel opens with a heading and text, so the panel itself
              takes focus first. In <strong>Billing</strong> and{" "}
              <strong>Notifications</strong>, press <kbd>Tab</kbd> again to
              reach the checkbox.
            </>,
          ],
          screenReader: [
            <>
              Moving into the list typically announces &ldquo;Account settings,
              tab list&rdquo; and then &ldquo;Profile, tab, selected, 1 of
              4&rdquo;.
            </>,
            <>
              Each panel takes its name from its tab, so on the way in you
              typically hear &ldquo;Billing&rdquo; and then &ldquo;tab
              panel&rdquo; or &ldquo;property page&rdquo;.
            </>,
            <>
              The three closed panels carry <code>hidden</code>, so browse mode
              reads only the open one.
            </>,
          ],
        },
        {
          id: "styled-buttons",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>Styled buttons that swap panels, broken on purpose.</strong>{" "}
              Real buttons, no tab roles, and closed panels faded out with{" "}
              <code className="whitespace-nowrap">opacity: 0</code>. It runs in a sandboxed frame, and{" "}
              <strong>Reset the broken example</strong> starts it again.
            </>
          ),
          stage: <BrokenTabsStage />,
          keyboard: [
            <>
              Every tab is its own Tab stop, so it takes four presses to get
              from <strong>Profile</strong> to whatever follows the tabs.
            </>,
            <>
              The arrow keys do nothing. <kbd>Home</kbd> and <kbd>End</kbd>{" "}
              would scroll the whole page, so this example holds it still to
              keep your place.
            </>,
            <>
              After <strong>Notifications</strong>, focus disappears. It is on
              the checkbox in the <strong>Billing</strong> panel, which is
              transparent but still there, and <kbd>Space</kbd> would change
              it.
            </>,
            <>
              The selected tab differs only by its text color (1.4.1). In
              grayscale it is very hard to pick out.
            </>,
          ],
          screenReader: [
            <>
              You typically hear &ldquo;Profile, button&rdquo;,
              &ldquo;Billing, button&rdquo; and so on: no tab role, no position,
              and nothing to say which one is selected.
            </>,
            <>
              Activating a button typically announces nothing new, because no
              state changes.
            </>,
            <>
              Browse mode reads all four panels one after another.{" "}
              <code className="whitespace-nowrap">opacity: 0</code> hides them from the eye only.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations here. Four named buttons are valid HTML, and a scanner
              cannot know they were meant to be tabs. The{" "}
              <a href="#testing" className={demoLink}>
                testing section
              </a>{" "}
              covers the keyboard pass that finds this in a minute.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: tablist, tab, tabpanel and a roving tabindex.                */
/* ------------------------------------------------------------------------ */

type Activation = "automatic" | "manual"

const TABS = [
  { label: "Profile", text: "Sam Rivera. Your public profile shows your name and photo.", checkbox: null },
  { label: "Billing", text: "Standard plan, renews on 1 March.", checkbox: "Email me each invoice" },
  { label: "Security", text: "Two-factor sign-in is on. Password changed 12 days ago.", checkbox: null },
  { label: "Notifications", text: "We send a summary every Monday.", checkbox: "Include weekend activity" },
]

const KEY_NAMES: Record<string, string> = {
  ArrowRight: "Right Arrow",
  ArrowLeft: "Left Arrow",
  Home: "Home",
  End: "End",
}

function AriaTabsStage() {
  const log = useDemoLog()
  const uid = useId()
  const [selected, setSelected] = useState(0)
  const [activation, setActivation] = useState<Activation>("automatic")
  // Manual activation can focus a tab that is not selected. It has to be the Tab
  // stop while it has focus, or Tab could stop on the selected tab instead of
  // leaving the list. null means the selected tab is the stop.
  const [focusStop, setFocusStop] = useState<number | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const cause = useRef("")

  const onKeyDown = (event: KeyboardEvent) => {
    // Alt+Left and the like belong to the browser.
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const current = tabRefs.current.findIndex((tab) => tab === document.activeElement)
    if (current === -1) return
    const last = TABS.length - 1
    let next: number
    switch (event.key) {
      case "ArrowRight":
        next = current === last ? 0 : current + 1
        break
      case "ArrowLeft":
        next = current === 0 ? last : current - 1
        break
      case "Home":
        next = 0
        break
      case "End":
        next = last
        break
      default:
        return
    }
    event.preventDefault()
    cause.current = `${KEY_NAMES[event.key]}: `
    tabRefs.current[next]?.focus()
    if (next === current) reportFocus()
    if (activation === "automatic") setSelected(next)
    setFocusStop(activation === "automatic" ? null : next)
  }

  const onListBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocusStop(null)
  }

  const clearCause = () => {
    cause.current = ""
  }

  // Runs after React has updated the page, so it reports what is really there.
  const reportFocus = () => {
    const why = cause.current
    cause.current = ""
    if (why === "pointer") return
    window.setTimeout(() => {
      const focused = tabRefs.current.find((tab) => tab === document.activeElement)
      const chosen = tabRefs.current.find((tab) => tab?.getAttribute("aria-selected") === "true")
      if (!focused || !chosen) return
      const place = `${why}${why ? "focus" : "Focus"} is on the ${describeElement(focused)}, ${tabRefs.current.indexOf(focused) + 1} of ${TABS.length}`
      log(
        focused === chosen
          ? `${place}. It is selected and its panel is showing.`
          : `${place}. “${chosen.textContent}” is still selected until you press Enter or Space.`,
      )
    }, 0)
  }

  const onTabClick = (index: number) => {
    const already = index === selected
    setSelected(index)
    setFocusStop(null)
    // Safari does not focus a button when it is clicked.
    cause.current = "pointer"
    tabRefs.current[index]?.focus()
    cause.current = ""
    log(
      already
        ? `“${TABS[index].label}” was already selected, so nothing changed.`
        : `“${TABS[index].label}” is now selected and its panel is showing. “${TABS[selected].label}” is hidden.`,
    )
  }

  return (
    <div>
      <fieldset className="mb-3">
        <legend className="text-sm font-semibold text-slate-900 dark:text-white">Activation</legend>
        <div className="mt-1 flex flex-wrap gap-x-5">
          {(
            [
              ["automatic", "Automatic: arrows select"],
              ["manual", "Manual: Enter or Space selects"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-800 dark:text-slate-200"
            >
              <input
                type="radio"
                name={`${uid}-activation`}
                value={value}
                checked={activation === value}
                onChange={() => setActivation(value)}
                className={cn("h-4 w-4 accent-blue-700 dark:accent-blue-400", demoFocus)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <ExamplePage>
        <h3 id={`${uid}-title`} className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
          Account settings
        </h3>
        <div
          role="tablist"
          aria-labelledby={`${uid}-title`}
          onKeyDown={onKeyDown}
          onBlur={onListBlur}
          className="mt-3 flex flex-wrap gap-x-1 border-b border-slate-500 dark:border-slate-400"
        >
          {TABS.map((tab, i) => {
            const isSelected = i === selected
            return (
              <button
                key={tab.label}
                ref={(el) => {
                  tabRefs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${i}`}
                aria-selected={isSelected}
                aria-controls={`${uid}-panel-${i}`}
                tabIndex={i === (focusStop ?? selected) ? 0 : -1}
                onPointerDown={() => {
                  cause.current = "pointer"
                }}
                onPointerUp={clearCause}
                onPointerCancel={clearCause}
                onFocus={reportFocus}
                onClick={() => onTabClick(i)}
                className={cn(
                  // The bar under the selected tab carries the state without color.
                  "min-h-11 rounded-t-md border-b-4 px-3 text-sm font-semibold",
                  demoFocus,
                  isSelected
                    ? "border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-400 dark:bg-blue-950/60 dark:text-blue-100 forced-colors:border-[color:Highlight]"
                    : // Forced colors mode paints transparent borders, so hide this one by name.
                      "border-transparent text-slate-700 forced-colors:border-[color:Canvas] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
        {TABS.map((tab, i) => (
          <div
            key={tab.label}
            role="tabpanel"
            id={`${uid}-panel-${i}`}
            aria-labelledby={`${uid}-tab-${i}`}
            // The APG asks for this when a panel does not start with something focusable.
            tabIndex={0}
            hidden={i !== selected}
            onFocus={(event) =>
              log(
                event.target === event.currentTarget
                  ? `Focus moved to the “${tab.label}” tab panel.`
                  : `Focus moved to the ${describeElement(event.target)} in the “${tab.label}” panel.`,
              )
            }
            className={cn("mt-4 min-h-24 rounded-md", demoFocus)}
          >
            <h4 className="text-base font-semibold text-slate-900 dark:text-white">{tab.label}</h4>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{tab.text}</p>
            {tab.checkbox ? (
              <label className="mt-1 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  defaultChecked
                  className={cn("h-5 w-5 accent-blue-700 dark:accent-blue-400", demoFocus)}
                />
                {tab.checkbox}
              </label>
            ) : null}
          </div>
        ))}
      </ExamplePage>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: styled buttons, inside a sandboxed frame.              */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Account settings</h3>
  <div class="tabs" id="tabs">
    ${TABS.map((tab, i) => `<button type="button" class="tab${i === 0 ? " active" : ""}" data-panel="p${i}">${tab.label}</button>`).join("\n    ")}
  </div>
  <!-- Closed panels are faded out, not hidden: a common transition recipe. -->
  <div class="panels">
    ${TABS.map(
      (tab, i) => `<div class="panel${i === 0 ? " show" : ""}" id="p${i}" data-name="${tab.label}">
      <h4>${tab.label}</h4>
      <p>${tab.text}</p>
      ${tab.checkbox ? `<label class="check"><input type="checkbox" checked> ${tab.checkbox}</label>` : ""}
    </div>`,
    ).join("\n    ")}
  </div>
</div>
`

const BROKEN_CSS = `
.tabs { display: flex; flex-wrap: wrap; gap: 0 4px; margin-top: 12px; border-bottom: 1px solid var(--control); }
.tab { font: inherit; font-size: 14px; font-weight: 600; min-height: 44px; padding: 0 12px; border: 0;
  background: none; color: var(--text); cursor: pointer; }
.tab.active { color: var(--accent); }
.panels { display: grid; margin-top: 16px; }
.panel { grid-area: 1 / 1; opacity: 0; pointer-events: none; }
.panel.show { opacity: 1; pointer-events: auto; }
.panel h4 { margin: 0; }
.panel p { margin: 4px 0; font-size: 14px; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; margin: 4px 0 0; cursor: pointer; }
.check input { width: 20px; height: 20px; margin: 0; }
@media (prefers-reduced-motion: no-preference) { .panel { transition: opacity 150ms; } }
`

const BROKEN_SCRIPT = `
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  var keys = { ArrowRight: "Right Arrow", ArrowLeft: "Left Arrow", Home: "Home", End: "End" };

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      if (tab.classList.contains("active")) {
        demoLog("\\u201c" + tab.textContent + "\\u201d was already showing. Nothing on the button says so.");
        return;
      }
      tabs.forEach(function (other) {
        other.classList.toggle("active", other === tab);
        document.getElementById(other.dataset.panel).classList.toggle("show", other === tab);
      });
      demoLog("The \\u201c" + tab.textContent + "\\u201d panel faded in. The button changed color and nothing else, so no new state is announced.");
    });
  });

  document.addEventListener("focusin", function (event) {
    var panel = event.target.closest(".panel");
    var where = "Focus moved to the " + demoDescribe(event.target);
    if (!panel) demoLog(where + ".");
    else if (panel.classList.contains("show")) demoLog(where + " in the \\u201c" + panel.dataset.name + "\\u201d panel.");
    else demoLog(where + " in the closed \\u201c" + panel.dataset.name + "\\u201d panel. You cannot see it.");
  });

  document.getElementById("tabs").addEventListener("keydown", function (event) {
    if (!keys[event.key] || event.ctrlKey || event.altKey || event.metaKey) return;
    // Nothing here handles these keys, so Home and End would scroll the whole
    // guide and the reader would lose the demo.
    var scrolls = event.key === "Home" || event.key === "End";
    event.preventDefault();
    var before = document.activeElement;
    setTimeout(function () {
      if (document.activeElement === before) {
        demoLog(keys[event.key] + (scrolls ? ": no tab moved. Left alone, it would scroll the whole page." : ": nothing happened.")
          + " Focus is still on the " + demoDescribe(before) + ".");
      }
    }, 0);
  });
})();
`

function BrokenTabsStage() {
  return <BrokenExample title="Broken tabs example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={250} />
}
