"use client"

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/accessible-combobox: the editable combobox with list
 * autocomplete from the guide's sections 4 to 6, against the text field with a
 * div of suggestions under it, run in a sandboxed frame.
 */
export function ComboboxDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Autocomplete, Built Two Ways"
      intro={
        <>
          <p>
            Here is the same &ldquo;Choose a fruit&rdquo; field twice: once as
            the combobox built in{" "}
            <a href="#full-html-markup" className={demoLink}>
              section 4
            </a>{" "}
            and{" "}
            <a href="#vanilla-js" className={demoLink}>
              section 6 of this guide
            </a>
            , and once as a text input with a <code>&lt;div&gt;</code> of
            clickable results under it. With a mouse you would struggle to tell
            them apart. Put the mouse down and try both.
          </p>
          <p>
            The log beside each example records what the keys did, which option{" "}
            <code>aria-activedescendant</code> points at, and what the live
            region said.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Choose a fruit</strong>, type <kbd>ap</kbd> and pause
          for a second.
        </>,
        <>
          Press <kbd>Down Arrow</kbd> twice. Is an option highlighted, and is
          the caret still in the field?
        </>,
        <>
          Press <kbd>Enter</kbd> to choose the highlighted option.
        </>,
        <>
          Clear the field, type <kbd>zz</kbd> and pause. Nothing matches.
        </>,
        <>
          Type <kbd>ap</kbd> again, then press <kbd>Escape</kbd>. Does the list
          close?
        </>,
        <>
          Type one more letter, then press <kbd>Tab</kbd>.
        </>,
      ]}
      versions={[
        {
          id: "combobox",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                <code>role=&quot;combobox&quot;</code> on the input, with a real
                listbox.
              </strong>{" "}
              Focus never leaves the field. The arrow keys move{" "}
              <code>aria-activedescendant</code> from option to option, and a
              polite live region reports the result count.
            </>
          ),
          stage: <ComboboxStage />,
          keyboard: [
            <>
              <kbd>Down Arrow</kbd> and <kbd>Up Arrow</kbd> move the highlight
              and wrap at the ends. The caret stays in the field, so you can
              carry on typing at any point.
            </>,
            <>
              <kbd>Enter</kbd> puts the highlighted option in the field and
              closes the list.
            </>,
            <>
              <kbd>Escape</kbd> closes the list and keeps your text. Pressed
              again, it clears the field.
            </>,
            <>
              <kbd>Tab</kbd> closes the list and goes straight to{" "}
              <strong>Add to order</strong>. Options are never Tab stops.
            </>,
          ],
          screenReader: [
            <>
              The field is announced as a combobox with its name, and typically
              as collapsed or expanded.
            </>,
            <>
              When you pause after typing <kbd>ap</kbd>, &ldquo;5 results
              available&rdquo; is announced without moving focus. For{" "}
              <kbd>zz</kbd> it is &ldquo;No results found&rdquo;.
            </>,
            <>
              Each arrow press announces the option, typically with its
              position: &ldquo;Apricot, 2 of 5&rdquo;.
            </>,
          ],
          note: (
            <>
              <strong>Only need plain strings?</strong> A native{" "}
              <a href="#native-datalist-first" className={demoLink}>
                input with a <code>&lt;datalist&gt;</code>
              </a>{" "}
              gives you suggestions with none of this code. If you do need a
              combobox, ship a tested library rather than this example: it
              leaves out async results and long virtualized lists.
            </>
          ),
        },
        {
          id: "div-suggestions",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                A text input with a <code>&lt;div&gt;</code> of results, broken
                on purpose.
              </strong>{" "}
              Typing filters the list and clicking a result fills the field, so
              it passes a quick look with a mouse. It runs in a sandboxed frame.
            </>
          ),
          stage: <BrokenSuggestionsStage />,
          keyboard: [
            <>
              The arrow keys never reach the suggestions, so nothing is
              highlighted and <kbd>Enter</kbd> has nothing to choose. You have
              to type the whole word yourself.
            </>,
            <>
              <kbd>Escape</kbd> does nothing. The list stays open until you
              click somewhere or empty the field.
            </>,
            <>
              <kbd>Tab</kbd> skips every suggestion and lands on{" "}
              <strong>Add to order</strong>, which is hidden under the list that
              is still open.
            </>,
          ],
          screenReader: [
            <>
              The field is announced as an ordinary text field. Nothing says
              that a list of suggestions exists.
            </>,
            <>
              Suggestions appear, change and run out in silence: there is no
              expanded state and no live region.
            </>,
            <>
              Someone who explores below the field finds loose text with no
              options, no position and no count.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations here, with the list closed or open. The input has a
              label and the results are plain text, so there is no broken markup
              to flag. The{" "}
              <a href="#testing" className={demoLink}>
                manual checks in this guide
              </a>{" "}
              find every one of these failures.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: role="combobox" on the input + aria-activedescendant.        */
/* ------------------------------------------------------------------------ */

const FRUIT = [
  "Apple", "Apricot", "Avocado", "Banana", "Blackberry", "Cherry",
  "Fig", "Grape", "Grapefruit", "Mango", "Papaya", "Pear",
]

const filterFruit = (text: string) =>
  FRUIT.filter((fruit) => fruit.toLowerCase().includes(text.trim().toLowerCase()))

const countMessage = (count: number) =>
  count === 0 ? "No results found" : `${count} ${count === 1 ? "result" : "results"} available`

function ComboboxStage() {
  const log = useDemoLog()
  const inputRef = useRef<HTMLInputElement>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [value, setValue] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [status, setStatus] = useState("")
  const [order, setOrder] = useState("")
  const baseId = useId()
  const inputId = `${baseId}-input`
  const listId = `${baseId}-list`

  const matches = filterFruit(value)
  const expanded = open && matches.length > 0

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Debounced, as the guide advises, so a fast typist hears one count, not five.
  const announce = (count: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const before = statusRef.current?.textContent
      flushSync(() => setStatus(countMessage(count)))
      const now = statusRef.current?.textContent
      if (now !== before) log(`The live region now says “${now}”. Focus did not move.`)
    }, 600)
  }

  const close = () => {
    window.clearTimeout(timer.current)
    setOpen(false)
    setActive(-1)
    setStatus("")
  }

  const expandedNow = () => `aria-expanded is “${inputRef.current?.getAttribute("aria-expanded")}”`

  /** Virtual focus: only the attribute and the highlight move, never real focus. */
  const moveTo = (index: number, key: string) => {
    if (!expanded) announce(matches.length)
    flushSync(() => {
      setOpen(true)
      setActive(index)
    })
    const option = document.getElementById(inputRef.current?.getAttribute("aria-activedescendant") ?? "")
    option?.scrollIntoView({ block: "nearest" })
    log(
      `${key}: aria-activedescendant points at “${option?.textContent}”, ${index + 1} of ${matches.length}. Focus is still on the ${describeElement(document.activeElement)}.`,
    )
  }

  const choose = (index: number, how: string) => {
    flushSync(() => {
      setValue(matches[index])
      close()
    })
    log(
      `${how} “${inputRef.current?.value}”: it is in the field, the list is closed (${expandedNow()}) and focus is on the ${describeElement(document.activeElement)}.`,
    )
  }

  const onChange = (text: string) => {
    const count = filterFruit(text).length
    flushSync(() => {
      setValue(text)
      setOpen(true)
      setActive(-1)
    })
    log(`The field says “${text}” and ${count || "no"} ${count === 1 ? "option matches" : "options match"}. ${expandedNow()}.`)
    announce(count)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Let an input method editor keep its own Enter, Escape and arrow keys. Safari has
    // already ended the composition when its Enter arrives, and marks that key 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    const last = matches.length - 1
    const modified = event.ctrlKey || event.metaKey || event.shiftKey

    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      // The caret is moving, so the user is back in the text.
      setActive(-1)
      if (modified || event.altKey || event.key.startsWith("Arrow")) return
      // On a Mac, Home and End would scroll the page and leave the caret where it was.
      event.preventDefault()
      const caret = event.key === "Home" ? 0 : value.length
      event.currentTarget.setSelectionRange(caret, caret)
      return
    }
    // Shift, Ctrl and Cmd combinations select text or belong to the browser.
    if (modified) return

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault()
        if (last < 0) return
        if (event.altKey) {
          if (expanded) return
          announce(matches.length)
          flushSync(() => setOpen(true))
          log(`Alt + Down Arrow opened the list without highlighting an option. ${expandedNow()}.`)
        } else {
          moveTo(expanded && active < last ? active + 1 : 0, "Down Arrow")
        }
        return
      case "ArrowUp":
        event.preventDefault()
        if (event.altKey) {
          if (!open) return
          flushSync(close)
          log(`Alt + Up Arrow closed the list. ${expandedNow()}.`)
        } else if (last >= 0) {
          moveTo(expanded && active > 0 ? active - 1 : last, "Up Arrow")
        }
        return
      case "Enter":
        if (!expanded || active < 0) return
        event.preventDefault()
        choose(active, "Enter chose")
        return
      case "Escape":
        if (open || value) event.preventDefault()
        if (open) {
          flushSync(close)
          log(`Escape closed the list (${expandedNow()}). Your text, “${inputRef.current?.value}”, is unchanged.`)
        } else if (value) {
          flushSync(() => setValue(""))
          log("Escape with the list closed cleared the field.")
        }
    }
  }

  const onBlur = (event: FocusEvent<HTMLInputElement>) => {
    // Still the active element means the window lost focus, not the field.
    if (document.activeElement === event.target) return
    close()
    if (event.relatedTarget) {
      log(`Focus left the field for the ${describeElement(event.relatedTarget)}, and the list is closed.`)
    }
  }

  return (
    <ExamplePage className="min-h-[24rem]">
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Fruit order</p>
      <p className="text-sm text-muted-foreground">Pick a fruit to add to the order.</p>

      <label htmlFor={inputId} className="mt-4 block text-sm font-medium">
        Choose a fruit
      </label>
      <div className="relative mt-1 max-w-sm">
        <Input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-controls={listId}
          aria-expanded={expanded}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          onClick={() => {
            if (!open && matches.length) {
              setOpen(true)
              announce(matches.length)
            }
          }}
          onFocus={(event) => log(`Focus is on the ${describeElement(event.target)}. ${expandedNow()}.`)}
          onBlur={onBlur}
          className="dark:bg-slate-900"
        />
        <ul
          id={listId}
          role="listbox"
          aria-label="Fruit"
          // Browsers put a scrolling box in the Tab order unless it has a tabindex.
          tabIndex={-1}
          hidden={!expanded}
          // Keep focus in the field when an option, or the scrollbar, is pressed.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-[12.5rem] overflow-y-auto rounded-md border border-slate-500 bg-white p-1 shadow-lg dark:border-slate-400 dark:bg-slate-900"
        >
          {matches.map((fruit, i) => (
            <li
              key={fruit}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => choose(i, "A click chose")}
              className={cn(
                "cursor-pointer rounded px-3 py-2 text-sm",
                i === active
                  ? // The outline survives forced colors, where the background does not.
                    "bg-blue-700 font-semibold text-white outline outline-2 -outline-offset-2 outline-blue-700 dark:bg-blue-300 dark:text-slate-900 dark:outline-blue-300"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800",
              )}
            >
              {fruit}
            </li>
          ))}
        </ul>
        {open && matches.length === 0 ? (
          // Hidden from assistive technology: the live region says the same thing.
          <p
            aria-hidden="true"
            className="absolute inset-x-0 top-full z-10 mt-1 rounded-md border border-slate-500 bg-white px-4 py-3 text-sm shadow-lg dark:border-slate-400 dark:bg-slate-900"
          >
            No results found
          </p>
        ) : null}
        {/* Separate from the listbox, and in the page before it has anything to say. */}
        <div ref={statusRef} aria-live="polite" className="sr-only">
          {status}
        </div>
      </div>

      <Button
        type="button"
        className="mt-4"
        onClick={() => setOrder(FRUIT.includes(value) ? `${value} is in your order.` : "Choose a fruit from the list first.")}
      >
        Add to order
      </Button>
      <p role="status" className="mt-3 min-h-5 text-sm font-medium">
        {order}
      </p>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: a text input with a div of clickable results.          */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Fruit order</h3>
  <p class="muted">Pick a fruit to add to the order.</p>
  <label for="fruit">Choose a fruit</label>
  <div class="field">
    <input id="fruit" type="text" autocomplete="off">
    <!-- The common broken autocomplete: divs with click handlers, nothing else. -->
    <div class="results" id="results" hidden></div>
  </div>
  <button type="button" class="btn primary" id="add">Add to order</button>
  <p id="order"></p>
</div>
`

const BROKEN_CSS = `
.page { min-height: 24rem; }
.field { position: relative; max-width: 24rem; margin-bottom: 16px; }
.results { position: absolute; top: 100%; left: 0; right: 0; margin-top: 4px; padding: 4px; z-index: 1;
  background: var(--bg); border: 1px solid var(--control); border-radius: 6px; box-shadow: 0 10px 20px rgb(0 0 0 / 0.2); }
.result { padding: 8px 12px; border-radius: 4px; font-size: 14px; cursor: pointer; }
.result:hover { background: var(--surface); }
`

const BROKEN_SCRIPT = `
(function () {
  var FRUIT = ${JSON.stringify(FRUIT)};
  var input = document.getElementById("fruit");
  var results = document.getElementById("results");
  var order = document.getElementById("order");
  var shown = 0;

  input.addEventListener("input", function () {
    var text = input.value.trim().toLowerCase();
    var matches = FRUIT.filter(function (f) { return f.toLowerCase().indexOf(text) > -1; }).slice(0, 6);
    results.textContent = "";
    matches.forEach(function (fruit) {
      var row = document.createElement("div");
      row.className = "result";
      row.textContent = fruit;
      row.addEventListener("click", function () {
        input.value = fruit;
        results.hidden = true;
        demoLog("A click chose \\u201c" + fruit + "\\u201d. Only mouse and touch users can do that.");
      });
      results.appendChild(row);
    });
    shown = matches.length;
    if (!shown) results.textContent = "No results found";
    results.hidden = !text;
    if (text) demoLog("The field says \\u201c" + input.value + "\\u201d and " + (shown ? shown + " suggestions are" : "\\u201cNo results found\\u201d is") + " on screen. Nothing was announced.");
  });

  input.addEventListener("keydown", function (event) {
    var open = !results.hidden;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      demoLog((event.key === "ArrowDown" ? "Down" : "Up") + " Arrow: no suggestion was highlighted. Focus is still on the " + demoDescribe(document.activeElement) + ", and no code handles the key.");
    } else if (event.key === "Enter") {
      demoLog("Enter: nothing was chosen. The field still says \\u201c" + input.value + "\\u201d.");
    } else if (event.key === "Escape") {
      demoLog(open ? "Escape: nothing happened. The list is still open." : "Escape: nothing happened.");
    }
  });

  document.addEventListener("focusin", function (event) {
    if (event.target !== input && !results.hidden && shown) {
      demoLog("Focus skipped all " + shown + " suggestions and went to the " + demoDescribe(event.target) + ", underneath the list that is still open.");
    } else {
      demoLog("Focus is on the " + demoDescribe(event.target) + ".");
    }
  });

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".field")) results.hidden = true;
  });

  document.getElementById("add").addEventListener("click", function () {
    order.textContent = FRUIT.indexOf(input.value) > -1 ? input.value + " is in your order." : "Choose a fruit from the list first.";
  });
})();
`

function BrokenSuggestionsStage() {
  return (
    <BrokenExample
      title="Broken autocomplete example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={384}
    />
  )
}
