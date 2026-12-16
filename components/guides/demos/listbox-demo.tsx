"use client"

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/accessible-listbox: a long multi-select listbox with
 * roving tabindex, as in the guide's sections 6 and 7, against a list of
 * focusable divs with click handlers, run in a sandboxed frame. Multi-select
 * because that is where focus and selection come apart and can both be seen.
 */
export function ListboxDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Country List, Built Two Ways"
      intro={
        <>
          <p>
            This shop ships to some countries and not others, and the owner
            picks which. Sixteen options in a scrolling box is the kind of list
            this guide says can justify a{" "}
            <a href="#multi-select" className={demoLink}>
              multi-select listbox
            </a>
            . It also shows the idea that is hardest to get from prose: where
            you <em>are</em> and what you have <em>chosen</em> are two different
            things, and both have to be visible.
          </p>
          <p>
            In a{" "}
            <a href="#single-select-selection-follows-focus" className={demoLink}>
              single-select listbox
            </a>{" "}
            the two move together. Here they do not, so watch the focus outline
            and the ticks separately.
          </p>
        </>
      }
      steps={[
        <>
          Press <kbd>Tab</kbd> until you are in the country list. Two countries
          are already chosen.
        </>,
        <>
          Press <kbd>Down Arrow</kbd> three times. Does focus move? Did the
          selection change?
        </>,
        <>
          Press <kbd>Space</kbd> to choose the country you are on.
        </>,
        <>
          Press <kbd>End</kbd>, then <kbd>Home</kbd>, then type{" "}
          <kbd>sw</kbd> to jump to Sweden.
        </>,
        <>
          Press <kbd>Tab</kbd> again. How many presses until you reach{" "}
          <strong>Save countries</strong>?
        </>,
      ]}
      versions={[
        {
          id: "listbox",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                <code>role=&quot;listbox&quot;</code> with{" "}
                <code>aria-multiselectable</code> and roving tabindex.
              </strong>{" "}
              The whole list is one Tab stop. The arrow keys move focus,{" "}
              <kbd>Space</kbd> changes <code>aria-selected</code>, and each has
              its own visual cue.
            </>
          ),
          stage: <ListboxStage />,
          keyboard: [
            <>
              Arrow keys, <kbd>Home</kbd>, <kbd>End</kbd> and type-ahead move
              the focus outline. The ticks stay where they are until you press{" "}
              <kbd>Space</kbd>.
            </>,
            <>
              <kbd>Shift</kbd> + <kbd>Down Arrow</kbd> moves and selects as it
              goes, and <kbd>Ctrl</kbd> or <kbd>Cmd</kbd> + <kbd>A</kbd> selects
              everything, or clears it.
            </>,
            <>
              Iceland is unavailable but still reachable, so you can find out
              that it exists. <kbd>Space</kbd> will not select it.
            </>,
            <>
              One <kbd>Tab</kbd> leaves the list from wherever you are. Come
              back and you land on the first country you have chosen.
            </>,
          ],
          screenReader: [
            <>
              On entry you typically hear the list&apos;s name, &ldquo;Countries
              you ship to&rdquo;, that it is a list box, and that more than one
              option can be selected.
            </>,
            <>
              Each option is announced with its name, its position, such as
              &ldquo;4 of 16&rdquo;, and whether it is selected. Some screen
              readers mention only one of the two states.
            </>,
            <>
              <kbd>Space</kbd> announces the new state, because{" "}
              <code>aria-selected</code> changed on the focused option.
            </>,
          ],
          note: (
            <>
              <strong>Would checkboxes do?</strong> With six countries, yes:{" "}
              <a href="#decision" className={demoLink}>
                a labelled checkbox group
              </a>{" "}
              would be the better build, with no script at all. The listbox
              starts to pay for itself when the list is long enough to scroll
              and one Tab stop matters.
            </>
          ),
        },
        {
          id: "clickable-divs",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                Clickable <code>&lt;div&gt;</code>s, broken on purpose.
              </strong>{" "}
              Someone noticed the keyboard could not reach them and added{" "}
              <code>tabindex=&quot;0&quot;</code> to every row. That makes them
              focusable, but not operable. It runs in a sandboxed frame.
            </>
          ),
          stage: <BrokenListStage />,
          keyboard: [
            <>
              Every country is a Tab stop, so it takes sixteen presses to get
              past the list.
            </>,
            <>
              The arrow keys scroll the box and leave focus behind.{" "}
              <kbd>Home</kbd>, <kbd>End</kbd> and letters do not move focus
              either.
            </>,
            <>
              <kbd>Space</kbd> and <kbd>Enter</kbd> choose nothing. A{" "}
              <code>&lt;div&gt;</code> does not turn a key press into a click
              the way a button does.
            </>,
          ],
          screenReader: [
            <>
              Each row typically reads as its text alone, &ldquo;Canada&rdquo;:
              no option role, no position, no list name.
            </>,
            <>
              Nothing says which countries are chosen. The state is a CSS class,
              so it only exists as a tint.
            </>,
            <>
              The tint is also the only visual cue, which fails anyone who
              cannot tell the two backgrounds apart.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version. A focusable <code>&lt;div&gt;</code>{" "}
              with text in it is legal HTML, and a scanner cannot know these
              were meant to be options. The first step in{" "}
              <a href="#testing" className={demoLink}>
                the testing section
              </a>
              , pressing Tab once, finds it in seconds.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: multi-select listbox with roving tabindex.                   */
/* ------------------------------------------------------------------------ */

const COUNTRIES = [
  "Australia", "Austria", "Belgium", "Canada", "Denmark", "Finland", "France", "Iceland (no courier)",
  "Ireland", "Italy", "Japan", "Netherlands", "Norway", "Portugal", "Spain", "Sweden",
]
const UNAVAILABLE = 7
const INITIAL = [3, 8]
const LAST = COUNTRIES.length - 1

function ListboxStage() {
  const log = useDemoLog()
  const listRef = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: "", at: 0 })
  const anchor = useRef(INITIAL[0])
  // Focus enters on the first selected option, as the ARIA pattern asks.
  const [tabbable, setTabbable] = useState(INITIAL[0])
  const [selected, setSelected] = useState<ReadonlySet<number>>(() => new Set(INITIAL))
  const [status, setStatus] = useState("")
  const labelId = useId()

  const optionAt = (index: number) => listRef.current?.children[index] as HTMLElement | undefined

  /** Read back from the DOM, so the log shows the real state. */
  const describeOption = (option: Element | null | undefined) => {
    if (!option) return "nothing"
    const state = option.getAttribute("aria-disabled")
      ? "unavailable"
      : option.getAttribute("aria-selected") === "true"
        ? "selected"
        : "not selected"
    const position = [...(option.parentElement?.children ?? [])].indexOf(option) + 1
    return `“${option.textContent}”, ${position} of ${COUNTRIES.length}, ${state}`
  }

  const countSelected = () => listRef.current?.querySelectorAll('[aria-selected="true"]').length ?? 0

  const select = (next: Set<number>) => {
    next.delete(UNAVAILABLE)
    flushSync(() => {
      setSelected(next)
      setStatus("")
    })
  }

  const toggle = (index: number, how: string, note = "Focus did not move.") => {
    if (index === UNAVAILABLE) {
      log(`${how}: ${describeOption(optionAt(index))}. It can be focused, but not chosen.`)
      return
    }
    const next = new Set(selected)
    if (!next.delete(index)) next.add(index)
    anchor.current = index
    select(next)
    log(`${how}: aria-selected changed. It is now ${describeOption(optionAt(index))}. ${note}`.trim())
  }

  /** Focusing an option also makes it the Tab stop: see onFocus on the list. */
  const moveTo = (index: number, key: string) => {
    if (index < 0 || index > LAST) {
      log(`${key}: already at the ${index < 0 ? "first" : "last"} option. The list stops here and does not wrap.`)
      return false
    }
    optionAt(index)?.focus()
    log(`${key}: focus is on ${describeOption(document.activeElement)}. Still ${countSelected()} selected in all.`)
    return true
  }

  const typeAhead = (character: string, now: number, from: number) => {
    const text = now - typed.current.at < 700 ? typed.current.text + character : character
    typed.current = { text, at: now }
    // One letter, or the same one repeated, steps through matches. More letters narrow them.
    const repeated = [...text].every((c) => c === text[0])
    const query = repeated ? text[0] : text
    const start = repeated ? from + 1 : from
    for (let step = 0; step < COUNTRIES.length; step++) {
      const index = (start + step) % COUNTRIES.length
      if (COUNTRIES[index].toLowerCase().startsWith(query)) {
        moveTo(index, `Typed “${query}”`)
        return
      }
    }
    log(`Typed “${query}”: no country starts with that, so focus stayed put.`)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const current = [...event.currentTarget.children].indexOf(event.target as Element)
    const command = event.ctrlKey || event.metaKey
    const selectAll = command && event.key.toLowerCase() === "a"
    // Every other Ctrl, Cmd or Alt combination belongs to the browser.
    if (current < 0 || event.altKey || (command && !selectAll)) return

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const next = current + (event.key === "ArrowDown" ? 1 : -1)
      const key = event.key === "ArrowDown" ? "Down Arrow" : "Up Arrow"
      if (moveTo(next, key) && event.shiftKey) toggle(next, "With Shift held", "")
    } else if (event.key === "Home") {
      moveTo(0, "Home")
    } else if (event.key === "End") {
      moveTo(LAST, "End")
    } else if (event.key === " " && event.shiftKey) {
      const [from, to] = [anchor.current, current].sort((a, b) => a - b)
      select(new Set([...COUNTRIES.keys()].filter((i) => selected.has(i) || (i >= from && i <= to))))
      log(`Shift + Space selected everything from your last choice to here. ${countSelected()} selected in all.`)
    } else if (event.key === " ") {
      toggle(current, "Space")
    } else if (selectAll) {
      const all = selected.size === COUNTRIES.length - 1
      select(new Set(all ? [] : COUNTRIES.keys()))
      log(`Select all: ${countSelected()} selected. Iceland is skipped because it is unavailable.`)
    } else if (event.key.length === 1) {
      typeAhead(event.key.toLowerCase(), event.timeStamp, current)
    } else {
      return
    }
    event.preventDefault() // stop the arrows, Home, End and Space scrolling the page
  }

  const onFocus = (event: FocusEvent<HTMLUListElement>) => {
    if (event.target === event.currentTarget) {
      // A press on the edge of the box focuses the box. Pass it on to an option.
      optionAt(tabbable)?.focus()
      return
    }
    setTabbable([...event.currentTarget.children].indexOf(event.target))
    if (!event.currentTarget.contains(event.relatedTarget)) {
      log(`Focus entered the list on ${describeOption(event.target)}. It is the list's only Tab stop.`)
    }
  }

  const onBlur = (event: FocusEvent<HTMLUListElement>) => {
    // Still the active element means the window lost focus, not the list.
    if (document.activeElement === event.target || event.currentTarget.contains(event.relatedTarget)) return
    // Next time, focus enters on the first selected option, or the first of all.
    setTabbable(Math.max(0, COUNTRIES.findIndex((_, i) => selected.has(i))))
    if (event.relatedTarget) log(`Focus left the list in one step, for the ${describeElement(event.relatedTarget)}.`)
  }

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Shipping</p>
      <p id={labelId} className="mt-3 text-sm font-medium">
        Countries you ship to
      </p>
      <ul
        ref={listRef}
        role="listbox"
        aria-labelledby={labelId}
        aria-multiselectable="true"
        // The options hold the Tab stop. Without this, Firefox adds the scrolling box as another.
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        className="relative mt-1 max-h-64 max-w-sm overflow-y-auto rounded-md border border-slate-500 p-1 dark:border-slate-400"
      >
        {COUNTRIES.map((country, i) => {
          const disabled = i === UNAVAILABLE
          const chosen = selected.has(i)
          return (
            <li
              key={country}
              role="option"
              tabIndex={i === tabbable ? 0 : -1}
              aria-selected={disabled ? undefined : chosen}
              aria-disabled={disabled || undefined}
              onClick={(event) => {
                event.currentTarget.focus()
                toggle(i, "Click", "")
              }}
              className={cn(
                "flex min-h-10 scroll-my-1 items-center gap-3 rounded px-2 py-2 text-sm",
                "focus:outline focus:outline-[3px] focus:-outline-offset-2 focus:outline-blue-600 dark:focus:outline-blue-400",
                chosen && "bg-slate-100 font-semibold dark:bg-slate-800",
                disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                  disabled
                    ? "border-dashed border-slate-500 dark:border-slate-400"
                    : chosen
                      ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                      : "border-slate-500 dark:border-slate-400",
                )}
              >
                {chosen ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
              </span>
              {country}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-sm text-muted-foreground">
        {selected.size === 1 ? "1 country selected" : `${selected.size} countries selected`}
      </p>
      <Button
        type="button"
        className="mt-4"
        onClick={() => setStatus(`Saved. You ship to ${selected.size === 1 ? "1 country" : `${selected.size} countries`}.`)}
      >
        Save countries
      </Button>
      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </p>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: divs with tabindex="0" and a click handler.            */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Shipping</h3>
  <div class="list-label">Countries you ship to</div>
  <!-- The common broken list: focusable divs that only understand a click. -->
  <div class="list" id="list" tabindex="-1">
    ${COUNTRIES.map(
      (country, i) =>
        `<div class="row${INITIAL.includes(i) ? " selected" : ""}${i === UNAVAILABLE ? " off" : ""}" tabindex="0">${country}</div>`,
    ).join("\n    ")}
  </div>
  <p class="muted" id="count">2 countries selected</p>
  <button type="button" class="btn primary" id="save">Save countries</button>
  <p id="saved"></p>
</div>
`

const BROKEN_CSS = `
.list-label { margin-top: 12px; font-size: 14px; font-weight: 600; }
.list { position: relative; max-width: 24rem; max-height: 256px; overflow-y: auto; margin: 4px 0 8px; padding: 4px;
  border: 1px solid var(--control); border-radius: 6px; }
.row { min-height: 40px; padding: 9px 12px; border-radius: 4px; font-size: 14px; cursor: pointer; }
.list:focus { outline: none; }
.row:focus-visible { outline-offset: -2px; }
.row.selected { background: #dbeafe; }
.dark .row.selected { background: #1e3a8a; }
.row.off { color: var(--muted); cursor: not-allowed; }
`

const BROKEN_SCRIPT = `
(function () {
  var list = document.getElementById("list");
  var rows = Array.prototype.slice.call(list.querySelectorAll(".row"));
  var count = document.getElementById("count");
  var names = { ArrowDown: "Down Arrow", ArrowUp: "Up Arrow", Home: "Home", End: "End", " ": "Space", Enter: "Enter" };

  function total() { return list.querySelectorAll(".selected").length; }
  function words(n) { return n === 1 ? "1 country" : n + " countries"; }
  function quote(el) { return "\\u201c" + el.textContent + "\\u201d"; }

  rows.forEach(function (row) {
    row.addEventListener("click", function () {
      if (row.classList.contains("off")) return;
      row.classList.toggle("selected");
      count.textContent = words(total()) + " selected";
      demoLog("A click changed the background of " + quote(row) + ". No state changed, so nothing was announced.");
    });
  });

  document.addEventListener("focusin", function (event) {
    if (event.target === list) return;
    var stop = rows.indexOf(event.target) + 1;
    demoLog(stop
      ? "Tab stop " + stop + " of " + rows.length + " in the list: " + quote(event.target) + ". It has no role and no selected state."
      : "Focus is on the " + demoDescribe(event.target) + ".");
  });

  list.addEventListener("keydown", function (event) {
    var key = names[event.key] || (event.key.length === 1 ? "Typed \\u201c" + event.key + "\\u201d" : "");
    if (!key) return;
    var before = total();
    var top = list.scrollTop;
    setTimeout(function () {
      var scrolled = Math.abs(list.scrollTop - top) > 1;
      demoLog(key + ": focus is still on " + quote(document.activeElement) + " and " + (total() === before ? "nothing was chosen or cleared" : "the selection changed") + "." + (scrolled ? " The box just scrolled." : ""));
    }, 250);
  });

  document.getElementById("save").addEventListener("click", function () {
    document.getElementById("saved").textContent = "Saved. You ship to " + words(total()) + ".";
  });
})();
`

function BrokenListStage() {
  return (
    <BrokenExample
      title="Broken country list example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={440}
    />
  )
}
