"use client"

import { useId, useState, type MouseEvent, type SyntheticEvent } from "react"
import { ChevronDown } from "lucide-react"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-accordion: the same product FAQ as buttons
 * in headings (section 3 of the guide), as native <details> (section 1), and as
 * the clickable <div> headers the guide warns about, run in a sandboxed frame.
 */
export function AccordionDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Accordion, Built Three Ways"
      intro={
        <>
          <p>
            One short product FAQ, three builds. Two of them work: the button in
            a heading from{" "}
            <a href="#the-accordion" className={demoLink}>
              section 3
            </a>{" "}
            and the native <code>&lt;details&gt;</code> element from{" "}
            <a href="#native-details-summary" className={demoLink}>
              section 1
            </a>
            . The third is a <code>&lt;div&gt;</code> with a click handler. A
            mouse user would never know the difference.
          </p>
          <p>
            The log beside each example records where focus went and whether a
            section is really open or closed.
          </p>
        </>
      }
      steps={[
        <>
          Press <kbd>Tab</kbd>. Does focus reach{" "}
          <strong>Shipping and delivery</strong>?
        </>,
        <>
          Press <kbd>Enter</kbd> to open it, then <kbd>Space</kbd> to close it.
        </>,
        <>
          Open it again and press <kbd>Tab</kbd> to reach the link inside.
        </>,
        <>
          Close every section and press <kbd>Tab</kbd> all the way through. Can
          you always see where focus is?
        </>,
      ]}
      versions={[
        {
          id: "button-in-heading",
          kind: "accessible",
          label: "Button in a heading",
          summary: (
            <>
              <strong>
                A real <code>&lt;button&gt;</code> with <code>aria-expanded</code>,
                inside an <code>&lt;h4&gt;</code>.
              </strong>{" "}
              The title above them is an <code>&lt;h3&gt;</code>, so the headers
              sit one level down. Any number of sections can be open at once, and
              closed panels carry the <code>hidden</code> attribute.
            </>
          ),
          stage: <HeadingAccordionStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> stops on each header in turn. <kbd>Enter</kbd> and{" "}
              <kbd>Space</kbd> both toggle it, with no key handling in the code.
            </>,
            <>
              Focus stays on the header when a section opens. The next{" "}
              <kbd>Tab</kbd> goes to the link inside it.
            </>,
            <>
              The link in a closed section is skipped, because the whole panel is{" "}
              <code>hidden</code>.
            </>,
            <>
              The arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> still scroll
              the page. The APG used to suggest moving between headers with them,
              and dropped that in April 2026 because it stopped people scrolling
              an open panel.
            </>,
          ],
          screenReader: [
            <>
              Each header typically announces its name, &ldquo;button&rdquo;,
              &ldquo;collapsed&rdquo; or &ldquo;expanded&rdquo;, and its heading
              level.
            </>,
            <>
              The three sections appear in the list of headings, so you can jump
              to <strong>Warranty</strong> without passing the others.
            </>,
            <>
              Toggling typically announces the new state straight away, because{" "}
              <code>aria-expanded</code> changes on the focused button.
            </>,
          ],
          note: (
            <>
              <strong>One thing left out:</strong> these panels do not use{" "}
              <code>role=&quot;region&quot;</code>. It is optional, and three
              more landmarks would clutter the list for this page.{" "}
              <a href="#the-accordion" className={demoLink}>
                Section 3
              </a>{" "}
              explains when it earns its place.
            </>
          ),
        },
        {
          id: "native-details",
          kind: "accessible",
          label: "Native details",
          summary: (
            <>
              <strong>
                Three <code>&lt;details&gt;</code> elements. No ARIA, no state in
                script.
              </strong>{" "}
              The browser handles the keys, the open state and the hiding. The
              only script here writes the log.
            </>
          ),
          stage: <NativeDetailsStage />,
          keyboard: [
            <>
              The same keys work: <kbd>Tab</kbd> reaches each{" "}
              <code>&lt;summary&gt;</code>, and <kbd>Enter</kbd> or{" "}
              <kbd>Space</kbd> toggles it.
            </>,
            <>
              Links in a closed section are skipped, and focus stays on the
              summary when it opens.
            </>,
          ],
          screenReader: [
            <>
              The open or closed state is announced for you. The wording varies:
              some combinations say &ldquo;button&rdquo;, others
              &ldquo;disclosure triangle&rdquo;.
            </>,
            <>
              These summaries are not headings, so heading navigation finds
              &ldquo;Product questions&rdquo; and none of the sections under it.
              On a long page, that is a good reason to choose the button in a
              heading.
            </>,
          ],
        },
        {
          id: "div-headers",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>Clickable <code>&lt;div&gt;</code> headers, broken on purpose.</strong>{" "}
              Closed panels are squashed with <code className="whitespace-nowrap">max-height: 0</code> so they
              can animate. It runs in a sandboxed frame, and{" "}
              <strong>Reset the broken example</strong> starts it again.
            </>
          ),
          stage: <BrokenAccordionStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> skips all three headers. There is no way to open a
              section without a pointer.
            </>,
            <>
              Focus lands on <strong>Track an order</strong> instead, a link
              inside a closed section. You cannot see it.
            </>,
            <>
              <kbd>Enter</kbd> follows that link and <kbd>Space</kbd> would
              scroll the page, so neither opens a section. This example holds
              the page still to keep your place.
            </>,
            <>
              The next two presses of <kbd>Tab</kbd> go to two more invisible
              links, and then focus leaves the example.
            </>,
          ],
          screenReader: [
            <>
              The headers are read as plain text: no button, no heading, and no
              hint that a section is open or closed.
            </>,
            <>
              The answers in closed sections are typically read anyway, because{" "}
              <code className="whitespace-nowrap">max-height: 0</code> leaves them in the accessibility tree.
            </>,
            <>
              The chevron turns when a section opens, and nothing announces it.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations here. A <code>&lt;div&gt;</code> with a click handler
              looks like any other text to it. The{" "}
              <a href="#testing" className={demoLink}>
                testing section
              </a>{" "}
              starts with the <kbd>Tab</kbd> key for that reason.
            </>
          ),
        },
      ]}
    />
  )
}

const SECTIONS = [
  { title: "Shipping and delivery", text: "Orders ship within two business days.", link: "Track an order" },
  { title: "Returns and refunds", text: "Returns are free within 30 days of delivery.", link: "Start a return" },
  { title: "Warranty", text: "Every product has a two-year limited warranty.", link: "Read the warranty terms" },
]

const headerClass = cn(
  "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-base font-semibold text-slate-900 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800",
  demoFocus,
)

function ExampleLink({ children }: { children: string }) {
  const log = useDemoLog()
  const onClick = (event: MouseEvent) => {
    event.preventDefault()
    log(`“${children}” link activated. It is an example, so it goes nowhere.`)
  }
  return (
    <a
      href="#try-it"
      onClick={onClick}
      onFocus={(event) => log(`Focus moved to the ${describeElement(event.target)}, inside an open section.`)}
      className={cn("inline-flex min-h-8 items-center rounded-sm", demoLink, demoFocus)}
    >
      {children}
    </a>
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: a button in a heading, as in section 3 of the guide.         */
/* ------------------------------------------------------------------------ */

function HeadingAccordionStage() {
  const log = useDemoLog()
  const uid = useId()
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set())

  const toggle = (index: number, button: HTMLButtonElement) => {
    setOpen((prev) => {
      const next = new Set(prev)
      if (!next.delete(index)) next.add(index)
      return next
    })
    // After React has updated the page: report the real state.
    window.setTimeout(() => {
      const expanded = button.getAttribute("aria-expanded")
      const kept = document.activeElement === button ? " Focus stayed on the button." : ""
      log(
        `“${SECTIONS[index].title}” ${expanded === "true" ? "opened" : "closed"}: aria-expanded is now "${expanded}".${kept}`,
      )
    }, 0)
  }

  return (
    <ExamplePage>
      <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Product questions</h3>
      <div className="mt-3 divide-y divide-slate-300 border-y border-slate-300 dark:divide-slate-700 dark:border-slate-700">
        {SECTIONS.map((section, i) => {
          const isOpen = open.has(i)
          return (
            <div key={section.title} className="py-1">
              <h4>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${uid}-panel-${i}`}
                  onClick={(event) => toggle(i, event.currentTarget)}
                  onFocus={(event) =>
                    log(
                      `Focus moved to the ${describeElement(event.target)}, ${event.target.getAttribute("aria-expanded") === "true" ? "expanded" : "collapsed"}.`,
                    )
                  }
                  className={headerClass}
                >
                  {section.title}
                  <ChevronDown
                    aria-hidden="true"
                    className={cn("h-5 w-5 shrink-0 motion-safe:transition-transform", isOpen && "rotate-180")}
                  />
                </button>
              </h4>
              <div id={`${uid}-panel-${i}`} hidden={!isOpen} className="px-2 pb-3">
                <p className="text-sm text-slate-700 dark:text-slate-300">{section.text}</p>
                <p className="mt-1.5 text-sm">
                  <ExampleLink>{section.link}</ExampleLink>
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: native <details> and <summary>, as in section 1.             */
/* ------------------------------------------------------------------------ */

function NativeDetailsStage() {
  const log = useDemoLog()

  const onToggle = (event: SyntheticEvent<HTMLDetailsElement>, title: string) => {
    log(
      `The browser ${event.currentTarget.open ? "opened" : "closed"} “${title}”. Focus is on the ${describeElement(document.activeElement)}.`,
    )
  }

  return (
    <ExamplePage>
      <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Product questions</h3>
      <div className="mt-3 divide-y divide-slate-300 border-y border-slate-300 dark:divide-slate-700 dark:border-slate-700">
        {SECTIONS.map((section) => (
          <details key={section.title} onToggle={(event) => onToggle(event, section.title)} className="group py-1">
            <summary
              onFocus={(event) =>
                log(
                  `Focus moved to the ${describeElement(event.target)}, ${event.target.closest("details")?.open ? "expanded" : "collapsed"}.`,
                )
              }
              className={cn(headerClass, "list-none [&::-webkit-details-marker]:hidden")}
            >
              {section.title}
              <ChevronDown
                aria-hidden="true"
                className="h-5 w-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform"
              />
            </summary>
            <div className="px-2 pb-3">
              <p className="text-sm text-slate-700 dark:text-slate-300">{section.text}</p>
              <p className="mt-1.5 text-sm">
                <ExampleLink>{section.link}</ExampleLink>
              </p>
            </div>
          </details>
        ))}
      </div>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: clickable divs, inside a sandboxed frame.              */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Product questions</h3>
  <div class="accordion">
    ${SECTIONS.map(
      (section) => `<div class="item">
      <div class="head"><span>${section.title}</span>
        <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></div>
      <div class="body"><div class="inner">
        <p>${section.text}</p>
        <p><a href="#x">${section.link}</a></p>
      </div></div>
    </div>`,
    ).join("\n    ")}
  </div>
</div>
`

const BROKEN_CSS = `
.accordion { margin-top: 12px; border-top: 1px solid var(--line); }
.item { border-bottom: 1px solid var(--line); padding: 4px 0; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px;
  padding: 8px; border-radius: 6px; font-size: 16px; font-weight: 600; cursor: pointer; }
.head:hover { background: var(--surface); }
.chevron { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 2;
  stroke-linecap: round; stroke-linejoin: round; }
.item.open .chevron { transform: rotate(180deg); }
.body { max-height: 0; overflow: hidden; }
.item.open .body { max-height: 20em; }
.inner { padding: 0 8px 12px; font-size: 14px; }
.inner p { margin: 0 0 8px; }
@media (prefers-reduced-motion: no-preference) {
  .body { transition: max-height 200ms; }
  .chevron { transition: transform 150ms; }
}
`

const BROKEN_SCRIPT = `
(function () {
  document.querySelectorAll(".head").forEach(function (head) {
    head.addEventListener("click", function () {
      var open = head.parentNode.classList.toggle("open");
      demoLog("A click " + (open ? "opened" : "closed") + " \\u201c" + head.textContent.trim() + "\\u201d. The header is a div, so it has no expanded or collapsed state to announce.");
    });
  });

  document.addEventListener("focusin", function (event) {
    var item = event.target.closest(".item");
    if (!item) return;
    demoLog("Focus moved to the " + demoDescribe(event.target) + (item.classList.contains("open")
      ? ", inside an open section."
      : ", inside a closed section. You cannot see it."));
  });

  document.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    // Space on a link scrolls the whole guide, and the reader would lose the demo.
    if (event.key === " ") event.preventDefault();
    if (event.repeat) return;
    if (event.key === " ") {
      demoLog("Space: no section opened. Left alone, it would scroll the whole page.");
    } else if (event.key === "Enter" && event.target.closest("a")) {
      demoLog("Enter followed the " + demoDescribe(event.target) + ". No section opened.");
    }
  });

  window.addEventListener("blur", function () {
    demoLog("Focus left the example. No section header was ever a stop on the way.");
  });
})();
`

function BrokenAccordionStage() {
  return (
    <BrokenExample title="Broken accordion example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={260} />
  )
}
