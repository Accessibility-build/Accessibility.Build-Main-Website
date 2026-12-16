"use client"

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react"
import { ChevronDown, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/using-aria: the guide's opening claim, that ARIA
 * changes what is announced and nothing else. Native buttons on the page
 * against div role="button" in a sandboxed frame. Both expose the same role,
 * name and state; only one of them answers the keyboard.
 */
export function UsingAriaDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Button, Built Two Ways"
      intro={
        <>
          <p>
            A role is a promise, not a behavior. Here is one small order page
            twice: once with native <code>&lt;button&gt;</code> elements, and
            once with <code>&lt;div role=&quot;button&quot;&gt;</code>. They look
            the same, and the accessibility tree gives both the same role and
            the same names. Put the mouse down and press them with the keyboard.
          </p>
          <p>
            The log beside each example records which events the browser really
            sent, and what <code>aria-expanded</code> says afterwards.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Delivery details</strong> and press <kbd>Enter</kbd>.
        </>,
        <>
          Press <kbd>Space</kbd> on the same button.
        </>,
        <>
          Press <kbd>Tab</kbd> once more. Did you reach{" "}
          <strong>Email me the receipt</strong>?
        </>,
        <>
          Now click <strong>Delivery details</strong> with the mouse, and check
          what the log says about <code>aria-expanded</code>.
        </>,
      ]}
      versions={[
        {
          id: "native",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                Two native <code>&lt;button&gt;</code> elements.
              </strong>{" "}
              There is no role attribute and no keyboard code. The only ARIA is
              the <code>aria-expanded</code> and <code>aria-controls</code> pair
              from{" "}
              <a href="#roles-states-and-properties" className="font-medium underline underline-offset-2 hover:decoration-2">
                section 2
              </a>
              , because a plain button has no way to say whether its panel is
              open.
            </>
          ),
          stage: <NativeButtonStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> reaches both buttons in order, then the link after
              them.
            </>,
            <>
              <kbd>Enter</kbd> and <kbd>Space</kbd> both work, because the
              browser turns each one into a <code>click</code> event. One click
              handler covers mouse, touch and keyboard.
            </>,
          ],
          screenReader: [
            <>
              The first button is typically announced as &ldquo;Delivery
              details, button, collapsed&rdquo;, and as expanded once it is
              open, because the same handler updates the panel and{" "}
              <code>aria-expanded</code>.
            </>,
            <>
              &ldquo;Receipt sent&rdquo; is announced from a status message that
              was on the page, empty, from the start.
            </>,
          ],
        },
        {
          id: "div-role-button",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                Two <code>&lt;div role=&quot;button&quot;&gt;</code> elements,
                broken on purpose.
              </strong>{" "}
              Delivery details also has <code>tabindex=&quot;0&quot;</code> and{" "}
              <code>aria-expanded</code>. Email me the receipt has the role and
              nothing else. Each has a click handler, and that is all. It runs
              in a sandboxed frame.
            </>
          ),
          stage: <DivButtonStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> reaches <strong>Delivery details</strong>, but{" "}
              <kbd>Enter</kbd> and <kbd>Space</kbd> do not press it. Browsers
              turn key presses into clicks for real buttons, not for a{" "}
              <code>&lt;div&gt;</code>. <kbd>Space</kbd> may scroll the page
              instead.
            </>,
            <>
              <kbd>Tab</kbd> goes straight past{" "}
              <strong>Email me the receipt</strong>. A role does not put an
              element in the tab order.
            </>,
            <>
              Both work with a mouse or a finger, which is how this gets through
              review.
            </>,
          ],
          screenReader: [
            <>
              Delivery details is typically announced just like the real one:
              &ldquo;Delivery details, button, collapsed&rdquo;. Nothing warns
              the user that it will not respond.
            </>,
            <>
              Open it with a mouse and it is still announced as collapsed,
              because the script never updates <code>aria-expanded</code>.
            </>,
            <>
              In browse mode <kbd>Enter</kbd> may still work, because many
              screen readers send the element a click of their own. A quick
              screen reader check can pass while the keyboard alone fails.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version. The role exists, the names are there,
              and <code>aria-expanded</code> is allowed on a button. This is the
              valid but wrong ARIA that{" "}
              <a href="#testing" className={demoLink}>
                the testing section of this guide
              </a>{" "}
              says a scanner cannot flag.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: native buttons, with the disclosure code from section 2.     */
/* ------------------------------------------------------------------------ */

function NativeButtonStage() {
  const log = useDemoLog()
  const panelId = useId()
  const detailsRef = useRef<HTMLButtonElement>(null)
  const lastKey = useRef<string | null>(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState("")

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const expanded = event.target.getAttribute("aria-expanded")
    log(
      `Focus moved to the ${describeElement(event.target)}${expanded === null ? "." : `. aria-expanded is "${expanded}".`}`,
    )
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    lastKey.current = event.key === " " ? "Space" : event.key === "Enter" ? "Enter" : null
  }

  // detail is 0 when no pointer was involved: a key press, or a click sent by
  // assistive technology.
  const cause = (event: MouseEvent<HTMLElement>) => {
    const key = lastKey.current
    lastKey.current = null
    if (event.detail > 0) return "Click"
    return key ? `${key}: the browser sent a click event` : "A click arrived with no mouse and no key press"
  }

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const how = cause(event)
    const next = !open
    setOpen(next)
    // Read the attribute back after React has written it.
    window.setTimeout(() => {
      log(
        `${how}. The panel ${next ? "opened" : "closed"} and aria-expanded is now "${detailsRef.current?.getAttribute("aria-expanded")}".`,
      )
    }, 0)
  }

  const sendReceipt = (event: MouseEvent<HTMLButtonElement>) => {
    log(`${cause(event)}. The status message says “Receipt sent to sam@example.com.”`)
    setStatus("Receipt sent to sam@example.com.")
  }

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Order 2041</p>
      <p className="text-sm text-muted-foreground">Two items. Arrives Thursday.</p>
      <div onFocus={onFocus} onKeyDown={onKeyDown}>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            ref={detailsRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={toggle}
          >
            Delivery details
            <ChevronDown aria-hidden="true" className={cn(open && "rotate-180")} />
          </Button>
          <Button type="button" variant="outline" onClick={sendReceipt} className="border-slate-500 dark:border-slate-400">
            <Mail aria-hidden="true" />
            Email me the receipt
          </Button>
        </div>
        <div
          id={panelId}
          hidden={!open}
          className="mt-3 rounded-md border border-slate-300 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          Between 9 am and 1 pm, left with a neighbor if you are out.
        </div>
        <p className="mt-4 text-sm">
          <a
            href="#try-it"
            onClick={(event) => {
              event.preventDefault()
              log("“Return an item” was followed. In this example it goes nowhere.")
            }}
            className={cn(demoLink, demoFocus, "inline-block rounded-sm py-1")}
          >
            Return an item
          </a>
        </p>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </p>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: div role="button", inside a sandboxed frame.           */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Order 2041</h3>
  <p class="muted">Two items. Arrives Thursday.</p>
  <div class="row">
    <!-- Role, name, state and focus are all here. Enter and Space are not. -->
    <div class="btn primary" id="details" role="button" tabindex="0" aria-expanded="false" aria-controls="panel">Delivery details <span id="chevron" aria-hidden="true">▾</span></div>
    <!-- The role alone, so it is not even in the tab order. -->
    <div class="btn" id="receipt" role="button">Email me the receipt</div>
  </div>
  <div class="panel" id="panel" hidden>Between 9 am and 1 pm, left with a neighbor if you are out.</div>
  <p class="after"><a id="return" href="#return">Return an item</a></p>
  <p class="status" id="status" role="status"></p>
</div>
`

const BROKEN_CSS = `
.row { display: flex; flex-wrap: wrap; gap: 12px; }
.btn { user-select: none; }
.panel { margin-top: 12px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); font-size: 14px; }
.after { margin: 16px 0 0; font-size: 14px; }
.after a { display: inline-block; padding: 4px 0; }
.status { margin: 8px 0 0; min-height: 21px; font-size: 14px; font-weight: 600; }
`

const BROKEN_SCRIPT = `
(function () {
  var details = document.getElementById("details");
  var receipt = document.getElementById("receipt");
  var link = document.getElementById("return");
  var panel = document.getElementById("panel");
  var clicks = 0;

  function say(el) { return "\\u201c" + el.textContent.replace(/[^\\w ]/g, "").trim() + "\\u201d"; }

  /* All the behavior this version has: two click handlers. */
  details.addEventListener("click", function () {
    clicks++;
    panel.hidden = !panel.hidden;
    document.getElementById("chevron").textContent = panel.hidden ? "\\u25BE" : "\\u25B4";
    demoResize();
    demoLog("Click. The panel " + (panel.hidden ? "closed" : "opened") + ", but aria-expanded still says \\"" +
      details.getAttribute("aria-expanded") + "\\".");
  });
  receipt.addEventListener("click", function () {
    clicks++;
    document.getElementById("status").textContent = "Receipt sent to sam@example.com.";
    demoLog("Click. The receipt was sent. Only a pointer can do this here.");
  });

  /* Everything below only watches, for the log. */
  var tabbed = false;
  document.addEventListener("keydown", function (event) { tabbed = event.key === "Tab"; });
  document.addEventListener("mousedown", function () { tabbed = false; });
  document.addEventListener("focusin", function (event) {
    var el = event.target;
    var from = event.relatedTarget;
    var name = el === details ? say(el) + " button" : demoDescribe(el);
    var expanded = el.getAttribute("aria-expanded");
    var skipped = tabbed && ((el === link && from === details) || (el === details && from === link));
    demoLog("Focus moved to the " + name + (expanded === null ? "." : ". aria-expanded is \\"" + expanded + "\\".") +
      (skipped ? " " + say(receipt) + " was skipped: its tabIndex is " + receipt.tabIndex + "." : ""));
  });
  document.addEventListener("keydown", function (event) {
    if (event.target !== details || event.repeat) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    var before = clicks;
    var key = event.key === " " ? "Space" : "Enter";
    setTimeout(function () {
      if (clicks === before) demoLog(key + " on " + say(details) + ": the browser sent no click event, so the button did nothing.");
    }, 250);
  });
})();
`

function DivButtonStage() {
  return (
    <BrokenExample
      title="Broken button example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={220}
    />
  )
}
