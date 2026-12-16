"use client"

import { useId, useRef, useState, type FocusEvent } from "react"
import { flushSync } from "react-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/focus-management: the two moments where an app has to
 * place focus itself because the focused element is about to go. Deleting a
 * row is Pattern B from section 5; swapping the view is section 7. Modals are
 * left to the dialog guide, which has its own demo.
 */
export function FocusManagementDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same List, Built Two Ways"
      intro={
        <>
          <p>
            Two everyday actions destroy the element you are standing on:
            deleting a row, and opening a view that replaces the list. Somebody
            has to decide where focus goes next. In the first version the code
            decides, using the patterns from{" "}
            <a href="#focus-restoration" className={demoLink}>
              section 5
            </a>{" "}
            and{" "}
            <a href="#skip-links-route-change" className={demoLink}>
              section 7
            </a>
            . In the second nobody did.
          </p>
          <p>
            With a mouse both seem to work. Use the keyboard, and watch the
            log: it reports the focused element after every step.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Remove</strong> beside Mill Valley and press{" "}
          <kbd>Enter</kbd>.
        </>,
        <>
          Look for the focus ring. Then press <kbd>Tab</kbd> once. Where are
          you?
        </>,
        <>
          Go to <strong>Details</strong> beside Harbor Loop and press{" "}
          <kbd>Enter</kbd>.
        </>,
        <>
          Press <kbd>Tab</kbd> to reach <strong>Back to saved walks</strong> and
          use it. Are you back on Harbor Loop?
        </>,
        <>
          Remove every walk. Where does focus go when there is no row left?
        </>,
      ]}
      versions={[
        {
          id: "placed",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>Focus is placed on purpose, every time.</strong> A
              neighboring row gets focus before the deleted one leaves the
              page, and a new view starts at its own heading. The rows, the
              list and the heading have <code>tabindex=&quot;-1&quot;</code>, so
              a script can focus them and Tab skips them.
            </>
          ),
          stage: <PlacedFocusStage />,
          keyboard: [
            <>
              Removing Mill Valley puts focus on the next row, Quarry Ridge, and
              the ring shows it. <kbd>Tab</kbd> then reaches that row&apos;s own
              buttons.
            </>,
            <>
              Opening the details puts focus on the new heading. Going back
              returns it to the <strong>Details</strong> button you left from.
            </>,
            <>
              When the last walk goes, focus moves to the list&apos;s container,
              so you are still in the right place with nothing left to land on.
            </>,
          ],
          screenReader: [
            <>
              After a delete, you typically hear the row you moved to and
              &ldquo;Mill Valley removed, 3 walks left&rdquo; from a status
              message. The order varies.
            </>,
            <>
              Opening the details reads the heading, &ldquo;Harbor Loop&rdquo;,
              so you know the view changed and where you are in it.
            </>,
          ],
        },
        {
          id: "dropped",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>The screen updates and focus is forgotten, broken on purpose.</strong>{" "}
              It runs in a sandboxed frame. The list is redrawn after each
              change, which is what plenty of apps do, and nothing puts focus
              back.
            </>
          ),
          stage: <DroppedFocusStage />,
          keyboard: [
            <>
              After removing Mill Valley, focus is on nothing: no ring, and{" "}
              <kbd>Enter</kbd> has nothing to act on.
            </>,
            <>
              Where <kbd>Tab</kbd> goes next is up to the browser, since no
              element has focus. Here it typically starts the redrawn list
              again from its first row, so you pass everything you had already
              been through.
            </>,
            <>
              Details and Back do the same. Coming back leaves you to find
              Harbor Loop again yourself.
            </>,
          ],
          screenReader: [
            <>
              Nothing says the walk was removed, and nothing says the view
              changed. The button you pressed has gone and there is no next
              thing to hear.
            </>,
            <>
              Where the reading position ends up varies. It can be back at the
              start of the page, and in a list of forty rows that means walking
              past all of them again.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version, in the list or in the details view. A
              scan looks at one moment, and lost focus happens between two. An
              end-to-end test that checks the focused element after a delete
              does catch it: see{" "}
              <a href="#testing" className={demoLink}>
                how to test focus
              </a>
              .
            </>
          ),
        },
      ]}
    />
  )
}

const WALKS = [
  { id: "canal", name: "Canal Towpath", facts: "3 miles, flat and paved", about: "Starts at the lock gates and follows the water to the old brickworks." },
  { id: "harbor", name: "Harbor Loop", facts: "2 miles, step-free", about: "A circuit of both piers, with benches every few hundred yards." },
  { id: "mill", name: "Mill Valley", facts: "6 miles, steep in places", about: "Climbs past three ruined mills to the reservoir." },
  { id: "quarry", name: "Quarry Ridge", facts: "4 miles, loose gravel", about: "Follows the rim, with a fence on the open side." },
]

/* ------------------------------------------------------------------------ */
/* Built right: focus is placed before or as the old element goes.           */
/* ------------------------------------------------------------------------ */

/** The log's words for where focus is: rows, views and the list say what they are. */
function describePlace(el: Element | null) {
  return el?.getAttribute("data-place") ?? describeElement(el)
}

// These targets only ever get focus from a script, so the ring shows for
// :focus, not only :focus-visible: moved focus must never be invisible.
const placed =
  "rounded-md focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:focus:outline-blue-400"

function PlacedFocusStage() {
  const log = useDemoLog()
  const id = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const detailsHeadingRef = useRef<HTMLHeadingElement>(null)
  const [walks, setWalks] = useState(WALKS)
  const [openId, setOpenId] = useState<string | null>(null)
  const [status, setStatus] = useState("")
  const open = WALKS.find((walk) => walk.id === openId)
  const detailsButtonId = (walkId: string) => `${id}-details-${walkId}`

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    log(`Focus moved to ${describePlace(event.target)}.`)
  }

  const remove = (walk: (typeof WALKS)[number], button: HTMLElement) => {
    const row = button.closest("li")
    const neighbor = (row?.nextElementSibling ?? row?.previousElementSibling) as HTMLElement | null | undefined
    // Move first, then remove: the focused element never disappears.
    ;(neighbor ?? listRef.current)?.focus()
    const left = walks.length - 1
    flushSync(() => {
      setWalks((prev) => prev.filter((w) => w.id !== walk.id))
      setStatus(`${walk.name} removed, ${left} ${left === 1 ? "walk" : "walks"} left.`)
    })
    log(`Then “${walk.name}” left the page. Focus is still on ${describePlace(document.activeElement)}.`)
  }

  const openDetails = (walkId: string) => {
    flushSync(() => {
      setOpenId(walkId)
      setStatus("")
    })
    detailsHeadingRef.current?.focus()
  }

  const goBack = (walkId: string) => {
    flushSync(() => setOpenId(null))
    document.getElementById(detailsButtonId(walkId))?.focus()
  }

  const restore = () => {
    setWalks(WALKS)
    setStatus("All four walks are back.")
  }

  return (
    <ExamplePage>
      <div onFocus={onFocus} className="mt-1 flex min-h-[34rem] flex-col gap-4 min-[480px]:min-h-[22rem]">
        {open ? (
          <div>
            <h3
              ref={detailsHeadingRef}
              tabIndex={-1}
              data-place={`the heading “${open.name}”`}
              className={`text-lg font-semibold text-slate-900 dark:text-white ${placed}`}
            >
              {open.name}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{open.facts}</p>
            <p className="mt-3 max-w-prose text-sm">{open.about}</p>
            <Button type="button" variant="outline" onClick={() => goBack(open.id)} className="mt-4">
              <ArrowLeft aria-hidden="true" />
              Back to saved walks
            </Button>
          </div>
        ) : (
          <>
            <div ref={listRef} role="group" aria-labelledby={`${id}-title`} tabIndex={-1} data-place="the “Saved walks” list itself" className={placed}>
              <h3 id={`${id}-title`} className="text-lg font-semibold text-slate-900 dark:text-white">
                Saved walks
              </h3>
              {walks.length ? (
                <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
                  {walks.map((walk) => (
                    <li
                      key={walk.id}
                      tabIndex={-1}
                      data-place={`the “${walk.name}” row`}
                      className={`flex flex-wrap items-center justify-between gap-2 px-2 py-2 ${placed}`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{walk.name}</p>
                        <p className="text-sm text-muted-foreground">{walk.facts}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button id={detailsButtonId(walk.id)} type="button" variant="outline" size="sm" onClick={() => openDetails(walk.id)}>
                          Details<span className="sr-only"> of {walk.name}</span>
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={(event) => remove(walk, event.currentTarget)}>
                          Remove<span className="sr-only"> {walk.name}</span>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 px-2 py-2 text-sm text-muted-foreground">No saved walks.</p>
              )}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={restore} className="mt-auto self-start">
              Put all the walks back
            </Button>
          </>
        )}
        <p role="status" className="min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
          {status}
        </p>
      </div>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: redraw the screen and leave focus to chance.           */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page" id="app"></div>
`

const BROKEN_CSS = `
#app { min-height: 340px; }
@media (max-width: 400px) { #app { min-height: 540px; } }
ul { list-style: none; margin: 8px 0 16px; padding: 0; }
li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px; border-bottom: 1px solid var(--line); }
li p, .facts { margin: 0; font-size: 14px; }
li .name { font-weight: 600; }
.facts { color: var(--muted); }
li .btn { font-size: 14px; min-height: 36px; padding: 4px 12px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
li > div { position: relative; }
.pair { display: flex; gap: 8px; }
.about { font-size: 14px; margin: 12px 0 16px; }
`

const BROKEN_SCRIPT = `
(function () {
  var ALL = ${JSON.stringify(WALKS)};
  var walks = ALL.slice();
  var app = document.getElementById("app");

  function drawList() {
    app.innerHTML = "<h3>Saved walks</h3>" + (walks.length ? "<ul>" + walks.map(function (w) {
      return '<li><div><p class="name">' + w.name + '</p><p class="facts">' + w.facts + '</p></div><div class="pair">'
        + '<button type="button" class="btn" data-open="' + w.id + '">Details<span class="sr"> of ' + w.name + '</span></button>'
        + '<button type="button" class="btn" data-remove="' + w.id + '">Remove<span class="sr"> ' + w.name + '</span></button></div></li>';
    }).join("") + "</ul>" : '<p class="facts about">No saved walks.</p>')
      + '<button type="button" class="btn" data-restore>Put all the walks back</button>';
  }

  function drawDetails(w) {
    app.innerHTML = "<h3>" + w.name + '</h3><p class="facts">' + w.facts + '</p><p class="about">' + w.about + "</p>"
      + '<button type="button" class="btn" data-back="' + w.id + '">\\u2190 Back to saved walks</button>';
  }

  function report(what) {
    demoResize();
    var now = document.activeElement;
    demoLog(what + " Focus is on " + demoDescribe(now) + (now === document.body ? ". Nobody moved it." : "."));
  }

  app.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    var d = button.dataset;
    function find(id) { return ALL.filter(function (w) { return w.id === id; })[0]; }
    if (d.remove) {
      walks = walks.filter(function (w) { return w.id !== d.remove; });
      drawList();
      report("\\u201c" + find(d.remove).name + "\\u201d was removed and the list was redrawn.");
    } else if (d.open) {
      drawDetails(find(d.open));
      report("The details replaced the list.");
    } else if (d.back) {
      drawList();
      report("The list came back.");
    } else {
      walks = ALL.slice();
      drawList();
      report("All four walks are back.");
    }
  });

  document.addEventListener("focusin", function (event) {
    demoLog("Focus moved to " + demoDescribe(event.target) + ".");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && document.activeElement === document.body) {
      demoLog("Enter did nothing: no element has focus.");
    }
  });

  drawList();
})();
`

function DroppedFocusStage() {
  return (
    <BrokenExample
      title="Broken list example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={380}
    />
  )
}
