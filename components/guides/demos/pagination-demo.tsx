"use client"

import { useRef, useState, type FocusEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-pagination: the in-place pager from the
 * guide's sections 4 and 6 (buttons, because the results swap without a new
 * address), against the pager that rebuilds its own HTML on every change and
 * drops keyboard focus each time.
 */
export function PaginationDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Pager, Built Two Ways"
      intro={
        <>
          <p>
            Twenty walking trails, four to a page. The results change in place
            with no page load, so the controls are buttons, as{" "}
            <a href="#links-or-buttons" className={demoLink}>
              section 4 of this guide
            </a>{" "}
            recommends. Both pagers look much the same and both turn the page.
            The difference is what each control is called, and what happens to
            you after you press it.
          </p>
          <p>
            The test that shows it best: go to the right arrow and press{" "}
            <kbd>Enter</kbd> twice without touching anything in between.
          </p>
        </>
      }
      steps={[
        <>
          <kbd>Tab</kbd> through the page numbers and read their names in the log.
        </>,
        <>
          Stop on the right arrow and press <kbd>Enter</kbd>. The results change
          to page 2.
        </>,
        <>
          Press <kbd>Enter</kbd> again, without moving. Did you get page 3?
        </>,
        <>
          Press <kbd>Tab</kbd>. Where are you now?
        </>,
        <>Go to the last page with the right arrow, and note where focus is when you arrive.</>,
      ]}
      versions={[
        {
          id: "named",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                A named <code>&lt;nav&gt;</code>, buttons that say what they do,{" "}
                <code>aria-current=&quot;page&quot;</code>, and one status message.
              </strong>{" "}
              It runs on this page for real, and focus stays on the button you
              pressed.
            </>
          ),
          stage: <NamedPagerStage />,
          keyboard: [
            <>
              After <kbd>Enter</kbd> on the right arrow, focus is still on the
              right arrow. Press it again and you are on page 3.
            </>,
            <>
              On the last page the right arrow stays focusable, with{" "}
              <code>aria-disabled=&quot;true&quot;</code> and a handler that
              ignores it. The native <code>disabled</code> attribute would take
              focus away at the moment you arrive.
            </>,
            <>
              Every control is 40 by 40 CSS pixels, with a gap between them.
            </>,
          ],
          screenReader: [
            <>
              Each number says what it does: &ldquo;Go to page 3, button&rdquo;.
              The one you are on is &ldquo;Page 2, current page&rdquo;.
            </>,
            <>
              Turning the page announces the status message once: &ldquo;Showing 5
              to 8 of 20 trails, page 2 of 5&rdquo;. Sighted readers see the same
              line above the results.
            </>,
            <>
              The pager is in the landmarks list. Here it is called
              &ldquo;Example pagination&rdquo;; on your own page call it
              &ldquo;Pagination&rdquo;.
            </>,
          ],
        },
        {
          id: "re-rendered",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                Bare numbers, and a pager that rebuilds itself on every change,
                broken on purpose.
              </strong>{" "}
              It runs in a sandboxed frame. Every control is a real button and it
              works well with a mouse, which is how it gets through review.
            </>
          ),
          stage: <RerenderedPagerStage />,
          keyboard: [
            <>
              Pressing the right arrow replaces the pager&apos;s HTML, including
              the button you are on. Focus drops to the page itself, so the
              second <kbd>Enter</kbd> does nothing.
            </>,
            <>
              The next <kbd>Tab</kbd> does not carry on from the arrow. It starts
              again at the front of the pager, so every page turn costs you the
              whole row of numbers.
            </>,
          ],
          screenReader: [
            <>
              The controls are &ldquo;2, button&rdquo;, &ldquo;3, button&rdquo;. Out
              of context, a number does not say that it turns the page.
            </>,
            <>
              The current page is only a different background color. Nothing in the
              markup says which page you are on.
            </>,
            <>
              The results change in silence, and with focus gone there is often no
              sign that the button worked.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations here, before or after a page turn. A button called
              &ldquo;2&rdquo; has a name, so the rule for unnamed buttons passes,
              and no rule watches where focus goes after a click.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right.                                                              */
/* ------------------------------------------------------------------------ */

const trails = [
  ["Alder Loop", 4], ["Beacon Ridge", 11], ["Birch Hollow", 3], ["Cider Mill Path", 6],
  ["Copper Creek", 9], ["Deer Park Circuit", 5], ["Eastgate Steps", 2], ["Fern Valley", 7],
  ["Gorse Hill", 8], ["Heron Pond", 3], ["Iron Bridge Walk", 10], ["Juniper Bank", 6],
  ["Kestrel Edge", 13], ["Lantern Wood", 4], ["Mill Race", 5], ["North Quarry", 9],
  ["Orchard Lane", 2], ["Pine Saddle", 12], ["Quiet Fen", 6], ["Rowan Gap", 8],
] as const

const PER_PAGE = 4
const LAST = trails.length / PER_PAGE

const statusFor = (page: number) =>
  `Showing ${(page - 1) * PER_PAGE + 1} to ${page * PER_PAGE} of ${trails.length} trails, page ${page} of ${LAST}`

/** Safari does not focus a button when you click it, so check before saying where focus is. */
const focusNow = () => {
  const el = document.activeElement
  return !el || el === document.body
    ? "Focus is on the page itself, because this browser does not focus a button you click."
    : `Focus is still on the ${describeElement(el)}.`
}

function NamedPagerStage() {
  const log = useDemoLog()
  const statusRef = useRef<HTMLParagraphElement>(null)
  const [page, setPage] = useState(1)

  const goTo = (next: number) => {
    if (next < 1 || next > LAST) {
      log(`“${next < 1 ? "Previous page" : "Next page"}” is aria-disabled here, so nothing happened. ${focusNow()}`)
      return
    }
    setPage(next)
    // After React has updated the page, report what is really there.
    window.setTimeout(() => {
      log(`The status message says “${statusRef.current?.textContent}”. ${focusNow()}`)
    }, 0)
  }

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    if (event.target.matches(":focus-visible")) {
      log(`Focus moved to the ${describeElement(event.target)}${event.target.matches("[aria-current]") ? ", marked as the current page" : ""}.`)
    }
  }

  const control = cn(
    "inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-500 text-sm dark:border-slate-400",
    "aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:text-slate-500 dark:aria-disabled:text-slate-400",
    "[&:not([aria-disabled=true],[aria-current])]:hover:bg-slate-100 dark:[&:not([aria-disabled=true],[aria-current])]:hover:bg-slate-800",
    // Styled from the attribute, as in section 3. Weight and the heavy outline
    // carry the state as well as the fill.
    "aria-[current=page]:border-2 aria-[current=page]:border-slate-900 aria-[current=page]:bg-slate-900 aria-[current=page]:font-bold aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:underline-offset-4",
    "dark:aria-[current=page]:border-slate-100 dark:aria-[current=page]:bg-slate-100 dark:aria-[current=page]:text-slate-900",
    demoFocus,
  )

  return (
    <ExamplePage label="Example results">
      <h3 className="mt-1 text-lg font-semibold">Walking trails</h3>
      {/* The only announcement. Focus stays put, so nothing else talks over it. */}
      <p ref={statusRef} role="status" className="text-sm text-muted-foreground">
        {statusFor(page)}
      </p>
      <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
        {trails.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(([name, km]) => (
          <li key={name} className="flex justify-between gap-4 py-2.5">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground">{km} km</span>
          </li>
        ))}
      </ul>
      {/* Not just "Pagination": this one is an example inside a guide. */}
      <nav aria-label="Example pagination" onFocus={onFocus} className="mt-4">
        <ul className="flex flex-wrap gap-1.5">
          <li>
            <button
              type="button"
              aria-label="Previous page"
              aria-disabled={page === 1 ? true : undefined}
              onClick={() => goTo(page - 1)}
              className={control}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
          {Array.from({ length: LAST }, (_, i) => i + 1).map((n) => (
            <li key={n}>
              <button
                type="button"
                aria-label={n === page ? `Page ${n}` : `Go to page ${n}`}
                aria-current={n === page ? "page" : undefined}
                onClick={() => goTo(n)}
                className={control}
              >
                {n}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-label="Next page"
              aria-disabled={page === LAST ? true : undefined}
              onClick={() => goTo(page + 1)}
              className={control}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </nav>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the whole pager is rebuilt with innerHTML.             */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Walking trails</h3>
  <div id="results"></div>
  <div class="pager" id="pager"></div>
</div>
`

const BROKEN_CSS = `
#results { margin-top: 12px; border-top: 1px solid var(--line); font-size: 14px; }
.trail { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.trail span:last-child { color: var(--muted); }
.pager { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 16px; }
.pager button { font: inherit; font-size: 14px; width: 40px; height: 40px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--control); background: var(--bg); color: var(--text); }
.pager button.on { background: var(--accent); color: var(--accent-text); }
.pager button:disabled { color: var(--muted); border-style: dashed; cursor: not-allowed; }
`

const BROKEN_SCRIPT = `
(function () {
  var trails = ${JSON.stringify(trails)};
  var per = ${PER_PAGE};
  var last = ${LAST};
  var page = 1;
  var results = document.getElementById("results");
  var pager = document.getElementById("pager");

  // Every change throws the old pager away, along with whatever had focus.
  function render() {
    results.innerHTML = trails.slice((page - 1) * per, page * per).map(function (t) {
      return '<div class="trail"><span>' + t[0] + "</span><span>" + t[1] + " km</span></div>";
    }).join("");
    var html = '<button type="button" data-to="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + ">\\u2039</button>";
    for (var n = 1; n <= last; n++) {
      html += '<button type="button" data-to="' + n + '"' + (n === page ? ' class="on"' : "") + ">" + n + "</button>";
    }
    html += '<button type="button" data-to="' + (page + 1) + '"' + (page === last ? " disabled" : "") + ">\\u203a</button>";
    pager.innerHTML = html;
  }

  pager.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    page = Number(button.dataset.to);
    render();
    setTimeout(function () {
      demoLog("Page " + page + " is showing. Nothing was announced, and focus is on " + demoDescribe(document.activeElement) + ".");
    }, 0);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && document.activeElement === document.body) {
      demoLog("Enter: nothing happened. No button has focus.");
    }
  });

  document.addEventListener("focusin", function (event) {
    if (event.target.matches(":focus-visible")) demoLog("Focus moved to the " + demoDescribe(event.target) + ".");
  });

  render();
})();
`

function RerenderedPagerStage() {
  return (
    <BrokenExample
      title="Broken pagination example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={290}
    />
  )
}
