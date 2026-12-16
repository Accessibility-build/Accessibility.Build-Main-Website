"use client"

import { useEffect, useId, useRef, useState, type FocusEvent } from "react"
import { flushSync } from "react-dom"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-tooltip: a tooltip on a named button
 * (section 1 of the guide) and a toggletip beside a term (section 4), against
 * the hover-only CSS tooltip, run in a sandboxed frame.
 */
export function TooltipDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Two Tips, Built Two Ways"
      intro={
        <>
          <p>
            This loan estimate needs both patterns. <strong>Save</strong> has a
            tooltip, because the extra text describes a button that already has
            a name. The info icon beside <strong>APR</strong> is a toggletip,
            because the reader asks for the explanation. The second version
            gives both jobs to one hover-only CSS tooltip, the{" "}
            <code>data-tip</code> kind that CSS-only snippets use.
          </p>
          <p>
            Try it with the keyboard first, then with a mouse. The log beside
            each example records what appeared and where focus was.
          </p>
        </>
      }
      steps={[
        <>
          Tab to the info icon beside <strong>APR</strong> and press{" "}
          <kbd>Enter</kbd>. Can you reach it?
        </>,
        <>
          Press <kbd>Escape</kbd>.
        </>,
        <>
          Tab to <strong>Save</strong> and wait. Does any extra text appear?
        </>,
        <>
          Press <kbd>Escape</kbd> again. Is focus still on <strong>Save</strong>?
        </>,
        <>
          With a mouse, point at <strong>Save</strong>, then move the pointer
          onto the text that appears.
        </>,
      ]}
      versions={[
        {
          id: "tooltip-and-toggletip",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                A <code>role=&quot;tooltip&quot;</code> joined by{" "}
                <code>aria-describedby</code>, and a toggletip made from a button
                and a status message.
              </strong>{" "}
              The tooltip responds to focus as well as hover. The toggletip
              opens on a press.
            </>
          ),
          stage: <TipsStage />,
          keyboard: [
            <>
              The info icon is a real button, so <kbd>Tab</kbd> reaches it and{" "}
              <kbd>Enter</kbd> or <kbd>Space</kbd> shows the explanation.
            </>,
            <>
              The tooltip appears as soon as <strong>Save</strong> has focus, and
              stays until focus leaves or you close it. There is no timer.
            </>,
            <>
              <kbd>Escape</kbd> closes either one without moving focus.
            </>,
          ],
          screenReader: [
            <>
              <strong>Save</strong> typically announces &ldquo;Save,
              button&rdquo; and then its description, &ldquo;Keeps this estimate
              in your account for 30 days&rdquo;. Some screen readers pause
              before it or have a setting for it.
            </>,
            <>
              The icon typically announces &ldquo;More information about APR,
              button&rdquo;. Pressing it has the explanation read from the live region
              while focus stays put.
            </>,
          ],
          note: (
            <>
              <strong>With a mouse:</strong> you can move from{" "}
              <strong>Save</strong> onto the tooltip and it stays open, because
              one wrapper covers both and there is no gap between them. With{" "}
              <kbd>Escape</kbd> to dismiss and no timer, that covers the three
              rules of{" "}
              <a href="/wcag/1-4-13" className={demoLink}>
                1.4.13 Content on Hover or Focus
              </a>
              .
            </>
          ),
        },
        {
          id: "hover-only",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>A hover-only CSS tooltip, broken on purpose.</strong> The
              text sits in a <code>data-tip</code> attribute and is drawn by{" "}
              <code>:hover::after</code>. It runs in a sandboxed frame, and{" "}
              <strong>Reset the broken example</strong> starts it again.
            </>
          ),
          stage: <BrokenTipsStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> skips the info icon. It is a{" "}
              <code>&lt;span&gt;</code>, so the explanation of APR is out of
              reach.
            </>,
            <>
              <strong>Save</strong> takes focus and nothing appears. You would
              not know there was more to read.
            </>,
          ],
          screenReader: [
            <>
              <strong>Save</strong> announces &ldquo;Save, button&rdquo; and
              stops. The tooltip is generated by CSS and does not exist until a
              pointer hovers.
            </>,
            <>
              The icon is read as the letter &ldquo;i&rdquo; after
              &ldquo;APR&rdquo;, with no role and no explanation.
            </>,
          ],
          note: (
            <>
              <strong>With a mouse:</strong> the text vanishes as soon as the
              pointer leaves <strong>Save</strong>, so you cannot move onto it
              to read it with a screen magnifier, and <kbd>Escape</kbd> will not
              clear it. <strong>What an automated scan says:</strong> axe-core
              reports no violations here. Swapping in a <code>title</code>{" "}
              attribute is not the fix, as{" "}
              <a href="#the-title-attribute" className={demoLink}>
                section 2
              </a>{" "}
              explains.
            </>
          ),
        },
      ]}
    />
  )
}

const SAVE_TIP = "Keeps this estimate in your account for 30 days."
const APR_TIP = "APR is the yearly cost of the loan as a percentage."

/** Safari does not focus a button that is clicked, so focus may be on the page itself. */
function whereFocusIs() {
  const el = document.activeElement
  return el && el !== document.body ? `Focus is still on the ${describeElement(el)}.` : "Focus did not move."
}

/* ------------------------------------------------------------------------ */
/* Built right: the tooltip from section 1 and the toggletip from section 4. */
/* ------------------------------------------------------------------------ */

function TipsStage() {
  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Loan estimate</p>
      <AprToggletip />
      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">$212 a month for 48 months</p>
      <SaveWithTooltip />
    </ExamplePage>
  )
}

function AprToggletip() {
  const log = useDemoLog()
  const [message, setMessage] = useState("")
  const wrapperRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const show = () => {
    // Clear, then set after a short pause, so the live region really changes
    // and can announce again on a second press.
    window.clearTimeout(timer.current)
    setMessage("")
    timer.current = window.setTimeout(() => {
      setMessage(APR_TIP)
      log(`The explanation appeared in a status message, so it can be announced. ${whereFocusIs()}`)
    }, 100)
  }

  // Escape, or a press anywhere else, closes it. Both listen on the document:
  // after a click in Safari, focus is not on the button to hear the key. Each
  // also cancels a message that is still waiting to appear.
  useEffect(() => {
    const close = (why: string) => {
      window.clearTimeout(timer.current)
      if (!message) return
      setMessage("")
      log(why)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        close("You pressed somewhere else, so the explanation of APR closed.")
      }
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") close(`Escape closed the explanation. ${whereFocusIs()}`)
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [message, log])

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (!next || event.currentTarget.contains(next)) return
    window.clearTimeout(timer.current)
    if (message) {
      setMessage("")
      log("Focus moved on, so the explanation of APR closed.")
    }
  }

  return (
    <div
      ref={wrapperRef}
      className="mt-1 gap-3 sm:flex sm:items-center"
      onBlur={onBlur}
    >
      <p className="flex shrink-0 items-center text-base">
        6.4% APR
        <button
          type="button"
          aria-label="More information about APR"
          onClick={show}
          onFocus={(event) => log(`Focus moved to the ${describeElement(event.target)}.`)}
          className={cn("ml-2 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full", demoFocus)}
        >
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-blue-700 text-sm font-bold text-blue-700 dark:border-blue-400 dark:text-blue-400"
          >
            i
          </span>
        </button>
      </p>
      {/* Always in the page and empty until it is needed. The height is reserved. */}
      <div className="flex min-h-[3.75rem] items-center">
        <p
          role="status"
          className={cn(
            "max-w-sm text-sm",
            message &&
              "rounded-md border border-slate-500 bg-slate-100 px-3 py-2 dark:border-slate-400 dark:bg-slate-800",
          )}
        >
          {message}
        </p>
      </div>
    </div>
  )
}

function SaveWithTooltip() {
  const log = useDemoLog()
  const tipId = useId()
  const tipRef = useRef<HTMLSpanElement>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [status, setStatus] = useState("")
  const visible = (hovered || focused) && !dismissed

  // Apply the change first, then read the page: is the tooltip really showing?
  const update = (change: () => void, what: string) => {
    flushSync(change)
    log(`${what} the tooltip is ${tipRef.current?.hidden ? "hidden" : "showing"}.`)
  }

  // On the document, so Escape also clears a tooltip opened by hover alone.
  useEffect(() => {
    if (!visible) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      setDismissed(true)
      log(`Escape closed the tooltip. ${whereFocusIs()}`)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [visible, log])

  return (
    <div className="mt-4 min-h-28">
      {/* One wrapper covers the button and the tooltip, so hover carries across. */}
      <span
        className="relative inline-block"
        onMouseEnter={() =>
          update(() => {
            setHovered(true)
            setDismissed(false)
          }, "The pointer is over “Save” and")
        }
        onMouseLeave={() => update(() => setHovered(false), "The pointer left and")}
      >
        <Button
          type="button"
          aria-describedby={tipId}
          onFocus={() =>
            update(() => {
              setFocused(true)
              setDismissed(false)
            }, "Focus moved to the “Save” button and")
          }
          onBlur={() => setFocused(false)}
          onClick={() => {
            setStatus("Estimate saved.")
            log("Save ran. The tooltip only adds detail, so nothing depends on it.")
          }}
        >
          Save
        </Button>
        {/* The space above the box is padding, not margin: the pointer never
            crosses a gap that would close the tooltip. */}
        <span
          ref={tipRef}
          role="tooltip"
          id={tipId}
          hidden={!visible}
          onMouseEnter={(event) => {
            if (!event.currentTarget.hidden) log("The pointer moved onto the tooltip, and it is still showing.")
          }}
          className="absolute left-0 top-full z-10 block w-max max-w-[min(13.5rem,65vw)] pt-2 [&[hidden]]:hidden"
        >
          <span className="block rounded-md border border-slate-900 bg-slate-900 px-3 py-2 text-sm text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900">
            {SAVE_TIP}
          </span>
        </span>
      </span>
      <span role="status" className="ml-3 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: a hover-only CSS tooltip, inside a sandboxed frame.    */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Loan estimate</h3>
  <p class="rate">6.4% APR <span class="tip info" data-name="the info icon" data-tip="${APR_TIP}">i</span></p>
  <p class="cost">$212 a month for 48 months</p>
  <p class="row"><button type="button" class="btn primary tip" data-name="“Save”" data-tip="${SAVE_TIP}" id="save">Save</button>
    <span class="saved" id="saved" role="status"></span></p>
</div>
`

const BROKEN_CSS = `
.page { min-height: 272px; }
.rate { display: flex; align-items: center; gap: 12px; min-height: 60px; margin: 4px 0 0; font-size: 16px; }
.cost { margin: 4px 0 16px; font-size: 14px; }
.row { display: flex; align-items: center; gap: 12px; margin: 0; }
.saved { font-size: 14px; font-weight: 500; }
.info { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%;
  border: 2px solid var(--accent); color: var(--accent); font-size: 14px; font-weight: 700; cursor: help; }
.tip { position: relative; }
.tip::after { content: attr(data-tip); display: none; position: absolute; left: 0; top: calc(100% + 8px); z-index: 1;
  width: max-content; max-width: 216px; padding: 8px 12px; border-radius: 6px; background: var(--text); color: var(--bg);
  font-size: 14px; font-weight: 400; line-height: 1.4; text-align: left; white-space: normal; pointer-events: none; }
.tip:hover::after { display: block; }
.info::after { left: -80px; }
`

const BROKEN_SCRIPT = `
(function () {
  var tips = document.querySelectorAll(".tip");
  function showing(el) { return getComputedStyle(el, "::after").display !== "none"; }

  tips.forEach(function (tip) {
    tip.addEventListener("mouseenter", function () {
      if (showing(tip)) demoLog("The pointer is over " + tip.dataset.name + " and the tooltip is showing.");
    });
    tip.addEventListener("mouseleave", function () {
      setTimeout(function () {
        if (!showing(tip)) demoLog("The pointer left " + tip.dataset.name + " and the tooltip vanished, even if you were on your way to read it.");
      }, 0);
    });
  });

  document.addEventListener("focusin", function (event) {
    var tip = event.target.closest(".tip");
    demoLog("Focus moved to the " + demoDescribe(event.target) + (tip && !showing(tip)
      ? ". No tooltip appeared, because the CSS only answers to :hover."
      : "."));
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var open = Array.prototype.filter.call(tips, showing);
    demoLog(open.length
      ? "Escape: nothing happened. The tooltip is still covering what is under it."
      : "Escape: no tooltip was showing, so there was nothing to close.");
  });

  document.getElementById("save").addEventListener("click", function () {
    document.getElementById("saved").textContent = "Estimate saved.";
    demoLog("Save ran.");
  });
})();
`

function BrokenTipsStage() {
  return <BrokenExample title="Broken tooltip example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={272} />
}
