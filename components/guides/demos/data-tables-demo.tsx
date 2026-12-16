"use client"

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-data-tables: the sales table from the
 * guide's section 1, with real headers and with bold cells that only look like
 * headers. A small "read it cell by cell" tool under each table walks the
 * markup the way a screen reader's table commands do and shows which headers
 * it found.
 *
 * The tool is deliberately separate from the table. Making the cells focusable
 * or adding arrow keys to the table itself would turn a table people read into
 * a grid, which is the mistake the guide warns about.
 */
export function DataTablesDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Table, Built Two Ways"
      intro={
        <>
          <p>
            Here is the sales table from{" "}
            <a href="#the-minimum-viable-accessible-table" className={demoLink}>
              section 1 of this guide
            </a>{" "}
            twice: once with real header cells, and once with bold{" "}
            <code>&lt;td&gt;</code> cells that look the same. The buttons under
            each table stand in for a screen reader&apos;s table commands. They
            move one cell at a time, look up the headers in the markup, and show
            what is typically announced.
          </p>
          <p>
            If you have a screen reader running, skip the buttons and use its own
            table commands: <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+arrow keys in NVDA and
            JAWS, <kbd>Control</kbd>+<kbd>Option</kbd>+arrow keys in VoiceOver.
          </p>
        </>
      }
      steps={[
        <>
          Use the arrow buttons under the table to move to a number in the
          middle. With one of them focused, the arrow keys work too.
        </>,
        <>
          Read only the announcement. Can you tell which region and which column
          the number belongs to?
        </>,
        <>
          Press <kbd>Tab</kbd> through the example. Can you reach the column
          titles to sort?
        </>,
        <>
          Sort by <strong>Revenue</strong>, with the mouse if the keyboard cannot
          get there, and note what is announced.
        </>,
      ]}
      versions={[
        {
          id: "real-headers",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                A <code>&lt;caption&gt;</code>, and <code>&lt;th scope&gt;</code>{" "}
                on every header.
              </strong>{" "}
              This table is on this page for real, so a screen reader that lists
              tables will show it by its caption. Each column title holds a real sort button.
            </>
          ),
          stage: <RealTableStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> stops at each column title, because each one
              contains a <code>&lt;button&gt;</code>. <kbd>Enter</kbd> or{" "}
              <kbd>Space</kbd> sorts, and focus stays on the button.
            </>,
            <>
              The cells themselves are not Tab stops, and the table has no
              arrow-key handling of its own. It does not need any: this is a
              table people read, not a grid.
            </>,
          ],
          screenReader: [
            <>
              Arriving at the table typically gives its name and size:
              &ldquo;Q2 2026 sales by region, table, 4 rows, 3 columns&rdquo;.
            </>,
            <>
              Moving across a row gives each column header with its value, and
              moving down a column gives each row header with its value. Most
              screen readers repeat only the header that changed.
            </>,
            <>
              After sorting, <code>aria-sort</code> is on the new column, and a
              status message says &ldquo;Sorted by revenue, ascending&rdquo;.
            </>,
          ],
        },
        {
          id: "bold-cells",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                The same table with bold <code>&lt;td&gt;</code> cells for
                headers, broken on purpose.
              </strong>{" "}
              It runs in a sandboxed frame. Its title is a paragraph above the
              table, and its columns sort from a click handler on the cell.
            </>
          ),
          stage: <BoldCellsStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> goes straight past the table to the buttons under
              it. The column titles sort when clicked, but they are only cells
              with a click handler, so the keyboard cannot reach them.
            </>,
          ],
          screenReader: [
            <>
              The table has no name. It is typically announced as
              &ldquo;table, 4 rows, 3 columns&rdquo; and nothing else.
            </>,
            <>
              Each cell gives only its value: &ldquo;$39,480&rdquo;. Which region,
              and whether it is revenue or a target, is left for the listener to
              remember.
            </>,
            <>
              Sorting is silent. The rows change order and only the small arrow
              on screen shows it.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> with its default
              rules, axe-core reports nothing for this table. The check that
              finds it, <code>td-has-header</code>, is marked experimental and
              has to be switched on. Moving through the cells with a screen
              reader, as in{" "}
              <a href="#testing" className={demoLink}>
                the testing section
              </a>
              , finds it in seconds.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: caption, th scope, sort buttons and aria-sort.               */
/* ------------------------------------------------------------------------ */

type SortKey = "region" | "units" | "revenue"
type Cell = { row: number; col: number }

const columns: { key: SortKey; label: string }[] = [
  { key: "region", label: "Region" },
  { key: "units", label: "Units sold" },
  { key: "revenue", label: "Revenue" },
]

const sales = [
  { region: "North", units: 1204, revenue: 48160 },
  { region: "South", units: 987, revenue: 39480 },
  { region: "West", units: 1530, revenue: 61200 },
]

const moves = [
  { key: "ArrowLeft", label: "Move left", Icon: ArrowLeft, row: 0, col: -1 },
  { key: "ArrowUp", label: "Move up", Icon: ArrowUp, row: -1, col: 0 },
  { key: "ArrowDown", label: "Move down", Icon: ArrowDown, row: 1, col: 0 },
  { key: "ArrowRight", label: "Move right", Icon: ArrowRight, row: 0, col: 1 },
]

const textOf = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim()

/**
 * Reads a cell from the live table, not from the data above: the headers are
 * whatever <th scope> the markup really has. BROKEN_SCRIPT runs the same steps
 * over its own table and finds none.
 */
function readCell(table: HTMLTableElement, to: Cell, from: Cell | null) {
  const cell = table.rows[to.row].cells[to.col]
  const top = table.rows[0].cells[to.col]
  const start = table.rows[to.row].cells[0]
  const column = to.row > 0 && top.matches('th[scope="col"]') ? textOf(top) : null
  const row = to.col > 0 && start.matches('th[scope="row"]') ? textOf(start) : null

  const said: string[] = []
  if (!from) {
    const name = textOf(table.caption)
    said.push(...(name ? [name] : []), "table", `${table.rows.length} rows`, `${table.rows[0].cells.length} columns`)
  }
  // Typically only the header that changed is repeated.
  if (column && from?.col !== to.col) said.push(column)
  if (row && from?.row !== to.row) said.push(row)
  said.push(textOf(cell))
  if (cell.querySelector("button")) said.push("button")
  const sorted = cell.getAttribute("aria-sort")
  if (sorted && sorted !== "none") said.push(`sorted ${sorted}`)

  const headers = [column && `“${column}” (column)`, row && `“${row}” (row)`].filter(Boolean).join(" and ")
  return { said: said.join(", "), headers, isHeader: cell.tagName === "TH" }
}

function RealTableStage() {
  const log = useDemoLog()
  const toolId = useId()
  const tableRef = useRef<HTMLTableElement>(null)
  const [sort, setSort] = useState<{ key: SortKey; up: boolean }>({ key: "region", up: true })
  const [sortStatus, setSortStatus] = useState("")
  const [at, setAt] = useState<Cell | null>(null)
  const [reading, setReading] = useState<{ said: string; detail: string } | null>(null)

  const rows = [...sales].sort((a, b) => {
    const order =
      sort.key === "region" ? a.region.localeCompare(b.region) : a[sort.key] - b[sort.key]
    return sort.up ? order : -order
  })

  const sortBy = (key: SortKey, label: string) => {
    const up = sort.key === key ? !sort.up : true
    setSort({ key, up })
    setSortStatus(`Sorted by ${label.toLowerCase()}, ${up ? "ascending" : "descending"}.`)
    setAt(null)
    setReading(null)
    // After React has updated the table, report what the markup now says.
    window.setTimeout(() => {
      const th = tableRef.current?.querySelector('th[aria-sort]:not([aria-sort="none"])')
      const el = document.activeElement
      // Safari does not focus a button when you click it.
      const focus =
        !el || el === document.body
          ? "Focus is on the page itself, because this browser does not focus a button you click."
          : `Focus is on the ${describeElement(el)}.`
      log(`Rows sorted. aria-sort is now “${th?.getAttribute("aria-sort")}” on ${textOf(th)}. ${focus}`)
    }, 0)
  }

  const move = (step: (typeof moves)[number]) => {
    const table = tableRef.current
    if (!table) return
    const to = at ? { row: at.row + step.row, col: at.col + step.col } : { row: 0, col: 0 }
    if (!table.rows[to.row]?.cells[to.col]) {
      setReading({ said: "Edge of table", detail: "There is no cell in that direction." })
      log(`${step.label}: edge of the table.`)
      return
    }
    const result = readCell(table, to, at)
    const detail = result.headers
      ? `Headers tied to this cell: ${result.headers}.`
      : result.isHeader
        ? "This cell is itself a header."
        : "Headers tied to this cell: none."
    setAt(to)
    setReading({ said: result.said, detail })
    log(`Row ${to.row + 1}, column ${to.col + 1}. ${detail}`)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = moves.find((m) => m.key === event.key)
    if (!step || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    move(step)
  }

  // Keyboard focus only: a mouse click on a button is not a Tab stop.
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target.matches(":focus-visible")) log(`Focus moved to the ${describeElement(event.target)}.`)
  }

  const current = (row: number, col: number) =>
    at?.row === row && at.col === col &&
    "outline outline-[3px] -outline-offset-[3px] outline-blue-700 dark:outline-blue-400"

  return (
    <ExamplePage label="Example report" className="p-3 sm:p-5">
      <div onFocus={onFocus}>
        {/* Fits at 320px. If large text makes it wider, it scrolls here rather
            than breaking out; Tab reaches the sort buttons, so it needs no Tab
            stop of its own. */}
        <div className="relative -mx-1 mt-2 overflow-x-auto px-1">
          <table ref={tableRef} className="w-full max-w-lg border-collapse text-left text-sm">
            <caption className="pb-2 text-left text-lg font-semibold">Q2 2026 sales by region</caption>
            <thead>
              <tr>
                {columns.map((c, i) => {
                  const active = sort.key === c.key
                  const Icon = !active ? ChevronsUpDown : sort.up ? ArrowUp : ArrowDown
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={!active ? "none" : sort.up ? "ascending" : "descending"}
                      className={cn("border-b-2 border-slate-500 py-1 font-semibold sm:px-1", current(0, i))}
                    >
                      <button
                        type="button"
                        onClick={() => sortBy(c.key, c.label)}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-1 rounded px-1 text-left hover:bg-slate-100 dark:hover:bg-slate-800",
                          demoFocus,
                        )}
                      >
                        {c.label}
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.region} className="border-b border-slate-300 dark:border-slate-700">
                  <th scope="row" className={cn("px-1 py-2.5 font-semibold sm:px-2", current(i + 1, 0))}>
                    {r.region}
                  </th>
                  <td className={cn("px-1 py-2.5 tabular-nums sm:px-2", current(i + 1, 1))}>{r.units.toLocaleString("en-US")}</td>
                  <td className={cn("px-1 py-2.5 tabular-nums sm:px-2", current(i + 1, 2))}>
                    ${r.revenue.toLocaleString("en-US")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p role="status" className="mt-2 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
          {sortStatus}
        </p>

        <div className="mt-3 border-t border-slate-300 pt-4 dark:border-slate-700">
          <p id={toolId} className="text-sm font-semibold">
            Read it cell by cell
          </p>
          <div role="group" aria-labelledby={toolId} onKeyDown={onKeyDown} className="mt-2 flex gap-2">
            {moves.map((m) => (
              <Button
                key={m.key}
                type="button"
                variant="outline"
                size="icon"
                aria-label={m.label}
                onClick={() => move(m)}
                className="border-slate-500 dark:border-slate-400"
              >
                <m.Icon aria-hidden="true" />
              </Button>
            ))}
          </div>
          <div className="mt-3 min-h-28 rounded-md border border-slate-300 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold text-muted-foreground">Typically announced</p>
            <div role="status">
              {reading ? (
                <>
                  <p className="mt-1 text-base font-semibold">&ldquo;{reading.said}&rdquo;</p>
                  <p className="mt-1">{reading.detail}</p>
                </>
              ) : null}
            </div>
            {reading ? null : <p className="mt-1">Press any arrow button to enter the table.</p>}
          </div>
        </div>
      </div>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: bold td cells, no caption, sorting by click handler.   */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <p class="caption">Q2 2026 sales by region</p>
  <table id="table">
    <tbody id="rows">
      <tr class="head">
        <td data-key="0"><b>Region</b><span class="arrow" aria-hidden="true">↑</span></td>
        <td data-key="1"><b>Units sold</b><span class="arrow" aria-hidden="true">↕</span></td>
        <td data-key="2"><b>Revenue</b><span class="arrow" aria-hidden="true">↕</span></td>
      </tr>
      <tr><td><b>North</b></td><td>1,204</td><td>$48,160</td></tr>
      <tr><td><b>South</b></td><td>987</td><td>$39,480</td></tr>
      <tr><td><b>West</b></td><td>1,530</td><td>$61,200</td></tr>
    </tbody>
  </table>

  <!-- The reading tool is the same in both versions. Only the table is broken. -->
  <div class="tool">
    <p class="tool-title" id="tool-title">Read it cell by cell</p>
    <div class="moves" id="moves" role="group" aria-labelledby="tool-title">
      <button type="button" class="btn" data-row="0" data-col="-1" data-arrow="ArrowLeft" aria-label="Move left">←</button>
      <button type="button" class="btn" data-row="-1" data-col="0" data-arrow="ArrowUp" aria-label="Move up">↑</button>
      <button type="button" class="btn" data-row="1" data-col="0" data-arrow="ArrowDown" aria-label="Move down">↓</button>
      <button type="button" class="btn" data-row="0" data-col="1" data-arrow="ArrowRight" aria-label="Move right">→</button>
    </div>
    <div class="reading">
      <p class="reading-label">Typically announced</p>
      <div role="status"><p class="said" id="said"></p><p id="detail"></p></div>
      <p id="hint">Press any arrow button to enter the table.</p>
    </div>
  </div>
</div>
`

const BROKEN_CSS = `
.caption { font-size: 18px; font-weight: 600; margin: 0 0 8px; }
table { width: 100%; max-width: 32rem; border-collapse: collapse; font-size: 14px; }
td { padding: 10px 8px; border-bottom: 1px solid var(--line); }
.head td { cursor: pointer; border-bottom: 2px solid var(--control); }
.arrow { margin-left: 4px; }
td.at { outline: 3px solid var(--accent); outline-offset: -3px; }
.tool { margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--line); font-size: 14px; }
.tool p { margin: 0; }
.tool-title { font-weight: 600; }
.moves { display: flex; gap: 8px; margin-top: 8px; }
.moves .btn { width: 40px; padding: 0; }
.reading { margin-top: 12px; min-height: 112px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); }
.reading-label { font-size: 12px; font-weight: 600; color: var(--muted); }
.said { font-size: 16px; font-weight: 600; }
`

const BROKEN_SCRIPT = `
(function () {
  var table = document.getElementById("table");
  var body = document.getElementById("rows");
  var said = document.getElementById("said");
  var detail = document.getElementById("detail");
  var hint = document.getElementById("hint");
  var at = null;
  var sort = { key: 0, up: true };

  function text(el) {
    var copy = el.cloneNode(true);
    copy.querySelectorAll("[aria-hidden]").forEach(function (n) { n.remove(); });
    return copy.textContent.trim();
  }
  function show(words, more) {
    said.textContent = words ? "\\u201c" + words + "\\u201d" : "";
    detail.textContent = more;
    hint.hidden = !!words;
    demoResize();
  }
  function mark(cell) {
    var old = table.querySelector(".at");
    if (old) old.classList.remove("at");
    if (cell) cell.classList.add("at");
  }

  // The same lookup the other version runs over its own table.
  function read(to) {
    var cell = table.rows[to.row].cells[to.col];
    var top = table.rows[0].cells[to.col];
    var start = table.rows[to.row].cells[0];
    var column = to.row > 0 && top.matches('th[scope="col"]') ? text(top) : null;
    var row = to.col > 0 && start.matches('th[scope="row"]') ? text(start) : null;
    var words = [];
    if (!at) {
      if (table.caption) words.push(text(table.caption));
      words.push("table", table.rows.length + " rows", table.rows[0].cells.length + " columns");
    }
    if (column && (!at || at.col !== to.col)) words.push(column);
    if (row && (!at || at.row !== to.row)) words.push(row);
    words.push(text(cell));
    var found = [column, row].filter(Boolean).join(" and ");
    var more = "Headers tied to this cell: " + (found || "none") + ".";
    at = to;
    mark(cell);
    show(words.join(", "), more);
    demoLog("Row " + (to.row + 1) + ", column " + (to.col + 1) + ". " + more);
  }

  function move(button) {
    var to = at ? { row: at.row + Number(button.dataset.row), col: at.col + Number(button.dataset.col) } : { row: 0, col: 0 };
    if (!table.rows[to.row] || !table.rows[to.row].cells[to.col]) {
      show("Edge of table", "There is no cell in that direction.");
      demoLog(button.getAttribute("aria-label") + ": edge of the table.");
      return;
    }
    read(to);
  }

  var moves = document.getElementById("moves");
  moves.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (button) move(button);
  });
  moves.addEventListener("keydown", function (event) {
    var button = moves.querySelector('[data-arrow="' + event.key + '"]');
    if (!button || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    move(button);
  });

  // Sorting hangs off a click on the cell: no button, no aria-sort, no message.
  table.querySelector(".head").addEventListener("click", function (event) {
    var cell = event.target.closest("td");
    if (!cell) return;
    var key = Number(cell.dataset.key);
    sort = { key: key, up: sort.key === key ? !sort.up : true };
    var rows = Array.prototype.slice.call(body.rows, 1);
    var value = function (row) { return Number(text(row.cells[key]).replace(/[$,]/g, "")); };
    rows.sort(function (a, b) {
      var order = key === 0 ? text(a.cells[0]).localeCompare(text(b.cells[0])) : value(a) - value(b);
      return sort.up ? order : -order;
    });
    rows.forEach(function (row) { body.appendChild(row); });
    table.querySelectorAll(".arrow").forEach(function (arrow, i) {
      arrow.textContent = i !== key ? "\\u2195" : sort.up ? "\\u2191" : "\\u2193";
    });
    at = null;
    mark(null);
    show("", "");
    demoLog("Rows sorted by a click on a plain cell. Nothing was announced, and focus is on " + demoDescribe(document.activeElement) + ".");
  });

  document.addEventListener("focusin", function (event) {
    if (event.target.matches(":focus-visible")) demoLog("Focus moved to the " + demoDescribe(event.target) + ".");
  });
})();
`

function BoldCellsStage() {
  return (
    <BrokenExample
      title="Broken data table example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={440}
    />
  )
}
