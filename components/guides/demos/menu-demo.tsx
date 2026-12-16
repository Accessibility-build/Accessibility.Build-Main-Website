"use client"

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-menu: the "Actions" menu button from sections
 * 4 to 6 of the guide, against the div dropdown that usually ships in its place,
 * run in a sandboxed frame.
 */
export function MenuDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Menu Button, Built Two Ways"
      intro={
        <>
          <p>
            A file with an <strong>Actions</strong> button, twice. The items are
            commands, so this is a case where{" "}
            <code>role=&quot;menu&quot;</code> is the right choice. The first
            version follows the{" "}
            <a href="#keyboard" className={demoLink}>
              keyboard model in section 5
            </a>
            . The second is the dropdown many sites ship: a button that shows a
            box of clickable <code>&lt;div&gt;</code>s.
          </p>
          <p>
            The log beside each example records where focus actually went, which
            is most of what makes a menu work.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Actions</strong> and press <kbd>Enter</kbd>. Where is
          focus now?
        </>,
        <>
          Press <kbd>Down Arrow</kbd> twice, then type <kbd>D</kbd>.
        </>,
        <>
          Press <kbd>Escape</kbd>. Does the menu close?
        </>,
        <>
          With the menu open, choose <strong>Duplicate</strong> using only the
          keyboard.
        </>,
        <>
          With the menu open again, press <kbd>Tab</kbd>. Where does focus go,
          and what happens to the menu?
        </>,
      ]}
      versions={[
        {
          id: "menu-button",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                A menu button: <code>aria-haspopup=&quot;menu&quot;</code>,{" "}
                <code>aria-expanded</code> and a <code>role=&quot;menu&quot;</code>{" "}
                with a roving <code>tabindex</code>.
              </strong>{" "}
              Opening it moves focus to the first item. Escape brings focus back
              to the button.
            </>
          ),
          stage: <MenuButtonStage />,
          keyboard: [
            <>
              <kbd>Enter</kbd>, <kbd>Space</kbd> or <kbd>Down Arrow</kbd> opens
              the menu on the first item. <kbd>Up Arrow</kbd> opens it on the
              last.
            </>,
            <>
              The arrows wrap around, <kbd>Home</kbd> and <kbd>End</kbd> jump to
              the ends, and typing <kbd>D</kbd> moves between{" "}
              <strong>Duplicate</strong> and <strong>Delete</strong>.
            </>,
            <>
              <kbd>Escape</kbd> closes it and returns focus to{" "}
              <strong>Actions</strong>. Choosing an item does the same.
            </>,
            <>
              <kbd>Tab</kbd> closes it and carries on to the checkbox after it,
              without stepping through the items.
            </>,
          ],
          screenReader: [
            <>
              The button typically announces &ldquo;Actions, menu pop-up,
              collapsed, button&rdquo;, or words close to that.
            </>,
            <>
              On opening you typically hear the menu&apos;s name and the first
              item, often with its position: &ldquo;Duplicate, 1 of 4&rdquo;.
              The separator is not counted.
            </>,
            <>
              After a choice, the result is announced from a status message on
              the page, because the menu that could have said it has closed.
            </>,
          ],
          note: (
            <>
              <strong>If your items are links,</strong> do not copy this. A
              dropdown of destinations should be a disclosure button with a list
              of links, as in{" "}
              <a href="#navigation-disclosure" className={demoLink}>
                section 8
              </a>
              .
            </>
          ),
        },
        {
          id: "div-dropdown",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>A <code>&lt;div&gt;</code> dropdown, broken on purpose.</strong>{" "}
              The trigger is a real button, which is why it passes a quick look.
              The items are not. It runs in a sandboxed frame, and{" "}
              <strong>Reset the broken example</strong> starts it again.
            </>
          ),
          stage: <BrokenMenuStage />,
          keyboard: [
            <>
              <kbd>Enter</kbd> opens the box, but focus stays on{" "}
              <strong>Actions</strong>. Typing does nothing, and the arrow keys
              would scroll the page behind. This example holds it still to keep
              your place.
            </>,
            <>
              The items are <code>&lt;div&gt;</code>s, so no key can reach them.
              You can look at <strong>Duplicate</strong> but you cannot choose
              it.
            </>,
            <>
              <kbd>Escape</kbd> does nothing. <kbd>Tab</kbd> moves on and leaves
              the box open, covering the checkbox that now has focus.
            </>,
          ],
          screenReader: [
            <>
              You typically hear &ldquo;Actions, button&rdquo;. Nothing says it
              opens a menu or whether the menu is open.
            </>,
            <>
              Pressing it typically announces nothing. The items are plain text
              after the button, with no role to say they can be chosen.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version, open or closed. Each failure is in
              what the keys do, which is why the{" "}
              <a href="#testing" className={demoLink}>
                testing section
              </a>{" "}
              asks you to put the mouse away first.
            </>
          ),
        },
      ]}
    />
  )
}

const COMMANDS = [
  { label: "Duplicate", result: "“Team budget” duplicated." },
  { label: "Export as CSV", result: "“Team budget” exported as CSV." },
  { label: "Share with team", result: "“Team budget” shared with your team." },
  { label: "Delete", result: "“Team budget” moved to the bin." },
]
const LAST = COMMANDS.length - 1

const LINES = [
  ["Travel", "$4,200"],
  ["Software", "$2,900"],
  ["Training", "$1,500"],
  ["Equipment", "$3,100"],
]

const KEY_NAMES: Record<string, string> = {
  ArrowDown: "Down Arrow",
  ArrowUp: "Up Arrow",
  Home: "Home",
  End: "End",
  Enter: "Enter",
  " ": "Space",
}

const describe = (el: Element | null) => describeElement(el).replace("menuitem", "menu item")

/* ------------------------------------------------------------------------ */
/* Built right: button + role="menu", as in sections 4 to 6 of the guide.    */
/* ------------------------------------------------------------------------ */

function MenuButtonStage() {
  const log = useDemoLog()
  const uid = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [status, setStatus] = useState("")
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const spaceChoseItem = useRef(false)

  const logFocus = (what: string) => {
    window.setTimeout(() => log(`${what} Focus is on the ${describe(document.activeElement)}.`), 0)
  }

  const focusItem = (index: number) => {
    flushSync(() => setActive(index))
    itemRefs.current[index]?.focus()
  }

  const openMenu = (index: number, how: string) => {
    setStatus("")
    flushSync(() => setOpen(true))
    focusItem(index)
    logFocus(`${how} opened the menu: aria-expanded is now "${buttonRef.current?.getAttribute("aria-expanded")}".`)
  }

  const closeMenu = (returnFocus: boolean) => {
    flushSync(() => setOpen(false))
    if (returnFocus) buttonRef.current?.focus()
  }

  const choose = (index: number) => {
    closeMenu(true)
    setStatus(COMMANDS[index].result)
    logFocus(`“${COMMANDS[index].label}” ran and the menu closed.`)
  }

  // Clicking elsewhere closes the menu without pulling focus back.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setOpen(false)
      log("A click outside closed the menu.")
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open, log])

  const onButtonKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    // A key still held down from choosing an item must not press the button too.
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault()
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    event.preventDefault()
    openMenu(event.key === "ArrowDown" ? 0 : LAST, KEY_NAMES[event.key])
  }

  const onMenuKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Tab") {
      // Let Tab carry on through the page: close, but leave focus alone. Checked
      // before the modifiers, because Safari users may be pressing Option+Tab.
      closeMenu(false)
      logFocus(`${event.shiftKey ? "Shift+Tab" : "Tab"} closed the menu and focus carried on.`)
      return
    }
    // Other Ctrl, Alt and Command combinations belong to the browser.
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const current = itemRefs.current.findIndex((item) => item === document.activeElement)
    if (current === -1) return

    const moves: Record<string, number> = {
      ArrowDown: current === LAST ? 0 : current + 1,
      ArrowUp: current === 0 ? LAST : current - 1,
      Home: 0,
      End: LAST,
    }
    if (event.key in moves) {
      event.preventDefault() // Otherwise the page scrolls behind the menu.
      focusItem(moves[event.key])
      logFocus(`${KEY_NAMES[event.key]}.`)
    } else if (event.key === "Escape") {
      event.preventDefault()
      closeMenu(true)
      logFocus("Escape closed the menu.")
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      // The Enter or Space that opened the menu may still be held down.
      if (event.repeat) return
      spaceChoseItem.current = event.key === " "
      choose(current)
    } else if (event.key.length === 1) {
      // Typeahead: the next item that starts with this letter, wrapping around.
      const letter = event.key.toLowerCase()
      for (let step = 1; step <= COMMANDS.length; step++) {
        const index = (current + step) % COMMANDS.length
        if (COMMANDS[index].label.toLowerCase().startsWith(letter)) {
          event.preventDefault()
          focusItem(index)
          logFocus(`Typed “${letter}”.`)
          return
        }
      }
    }
  }

  return (
    <ExamplePage>
      <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Team budget</h3>
      <p className="text-sm text-muted-foreground">Spreadsheet, edited yesterday by Sam Rivera</p>
      <p role="status" className="mt-2 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </p>
      <div className="relative mt-2">
        <Button
          ref={buttonRef}
          id={`${uid}-button`}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={`${uid}-menu`}
          onClick={(event) => {
            if (open) {
              closeMenu(true)
              logFocus("The button closed the menu.")
            } else {
              // detail is 0 when a key, not a pointer, caused the click.
              openMenu(0, event.detail === 0 ? "Enter or Space" : "A click")
            }
          }}
          onKeyDown={onButtonKeyDown}
          onKeyUp={(event) => {
            // Some browsers click a button when Space is released on it, even if
            // the press began on a menu item. That would reopen the menu.
            if (event.key === " " && spaceChoseItem.current) event.preventDefault()
            spaceChoseItem.current = false
          }}
        >
          Actions
          <ChevronDown aria-hidden="true" />
        </Button>
        <ul
          ref={menuRef}
          id={`${uid}-menu`}
          role="menu"
          aria-labelledby={`${uid}-button`}
          hidden={!open}
          onKeyDown={onMenuKeyDown}
          className="absolute left-0 top-full z-10 mt-1 w-56 max-w-full rounded-md border border-slate-500 bg-white p-1 shadow-lg dark:border-slate-400 dark:bg-slate-900"
        >
          {COMMANDS.map((command, i) => (
            <Fragment key={command.label}>
              {i === LAST ? (
                <li role="separator" className="my-1 border-t border-slate-300 dark:border-slate-600" />
              ) : null}
              <li
                ref={(el) => {
                  itemRefs.current[i] = el
                }}
                role="menuitem"
                tabIndex={i === active ? 0 : -1}
                onClick={() => choose(i)}
                // focus, not focus-visible: after a mouse click on the button the
                // reader still needs to see which item the arrows will move from.
                className="flex min-h-10 cursor-pointer items-center rounded px-3 text-sm font-medium hover:bg-slate-100 focus:bg-slate-900 focus:text-white focus:outline focus:outline-2 focus:outline-offset-1 focus:outline-blue-600 dark:hover:bg-slate-800 dark:focus:bg-slate-100 dark:focus:text-slate-900 dark:focus:outline-blue-400"
              >
                {command.label}
              </li>
            </Fragment>
          ))}
        </ul>
      </div>
      <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
        <input type="checkbox" className={cn("h-5 w-5 accent-blue-700 dark:accent-blue-400", demoFocus)} />
        Available offline
      </label>
      {/* Something for the menu to open over, so nothing on the page moves. */}
      <ul className="mt-2 divide-y divide-slate-300 border-y border-slate-300 text-sm dark:divide-slate-700 dark:border-slate-700">
        {LINES.map(([name, amount]) => (
          <li key={name} className="flex justify-between gap-3 py-2">
            <span>{name}</span>
            <span>{amount}</span>
          </li>
        ))}
      </ul>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the div dropdown, inside a sandboxed frame.            */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Team budget</h3>
  <p class="meta">Spreadsheet, edited yesterday by Sam Rivera</p>
  <div class="dropdown" id="dropdown">
    <button type="button" class="btn primary" id="trigger">Actions <span aria-hidden="true">&#9662;</span></button>
    <div class="box">
      ${COMMANDS.map((command, i) => `${i === LAST ? '<div class="rule"></div>\n      ' : ""}<div class="item" data-result="${command.result}">${command.label}</div>`).join("\n      ")}
    </div>
  </div>
  <label class="check"><input type="checkbox" id="offline"> Available offline</label>
  <ul class="lines">
    ${LINES.map(([name, amount]) => `<li><span>${name}</span><span>${amount}</span></li>`).join("\n    ")}
  </ul>
</div>
`

const BROKEN_CSS = `
.meta { margin: 0 0 16px; font-size: 14px; color: var(--muted); }
.dropdown { position: relative; }
.box { display: none; position: absolute; left: 0; top: 100%; z-index: 1; width: 224px; max-width: 100%; margin-top: 4px;
  padding: 4px; border: 1px solid var(--control); border-radius: 6px; background: var(--bg); box-shadow: 0 8px 20px rgb(0 0 0 / 0.2); }
.dropdown.open .box { display: block; }
.item { display: flex; align-items: center; min-height: 40px; padding: 0 12px; border-radius: 4px; font-size: 14px;
  font-weight: 500; cursor: pointer; }
.item:hover { background: var(--surface); }
.rule { margin: 4px 0; border-top: 1px solid var(--line); }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; cursor: pointer; }
.check input { width: 20px; height: 20px; margin: 0; }
.lines { list-style: none; margin: 8px 0 0; padding: 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.lines li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid var(--line); }
`

const BROKEN_SCRIPT = `
(function () {
  var dropdown = document.getElementById("dropdown");
  var trigger = document.getElementById("trigger");
  var keys = { ArrowDown: "Down Arrow", ArrowUp: "Up Arrow", Home: "Home", End: "End", Escape: "Escape" };
  function isOpen() { return dropdown.classList.contains("open"); }
  function where() { return document.activeElement === trigger ? "the \\u201cActions\\u201d button" : demoDescribe(document.activeElement); }

  trigger.addEventListener("click", function () {
    dropdown.classList.toggle("open");
    demoLog(isOpen()
      ? "The box opened. Focus is still on " + where() + ", and nothing was announced."
      : "The box closed.");
  });

  document.querySelectorAll(".item").forEach(function (item) {
    item.addEventListener("click", function () {
      dropdown.classList.remove("open");
      demoLog("A click chose \\u201c" + item.textContent + "\\u201d. There is no way to do that from the keyboard.");
    });
  });

  document.addEventListener("keydown", function (event) {
    if (!isOpen() || event.ctrlKey || event.altKey || event.metaKey) return;
    var name = keys[event.key] || (/^[a-z]$/i.test(event.key) ? "Typed \\u201c" + event.key.toLowerCase() + "\\u201d" : "");
    if (!name) return;
    var before = document.activeElement;
    // Nothing here handles these keys, so they would scroll the whole guide and
    // the reader would lose the demo.
    var scrolls = /^(Arrow|Home|End)/.test(event.key);
    if (scrolls) event.preventDefault();
    setTimeout(function () {
      if (isOpen() && document.activeElement === before) {
        demoLog(name + (scrolls ? ": no item took focus. Left alone, it would scroll the page." : ": nothing happened.")
          + " The box is still open and focus is on " + where() + ".");
      }
    }, 0);
  });

  document.addEventListener("focusin", function (event) {
    if (event.target === trigger) demoLog("Focus moved to the \\u201cActions\\u201d button.");
    else demoLog("Focus moved to the " + demoDescribe(event.target) + (isOpen() ? ". The box is still open on top of it." : "."));
  });
})();
`

function BrokenMenuStage() {
  return <BrokenExample title="Broken menu example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={352} />
}
