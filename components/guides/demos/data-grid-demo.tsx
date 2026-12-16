"use client"

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { Pencil } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/accessible-data-grid: an editable role="grid" on a real
 * <table>, with the roving tabindex and edit mode from the guide's sections 5
 * and 7, against the same table with the role and tabindex="0" everywhere but
 * no keyboard behaviour, run in a sandboxed frame.
 */
export function DataGridDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Stock Sheet, Built Two Ways"
      intro={
        <>
          <p>
            A shop counts its shelves and types the numbers in as it goes. That
            is a fair reason to build a grid: the numbers are edited in place,
            cell after cell. If people only read them, a{" "}
            <a href="#decision" className={demoLink}>
              plain table
            </a>{" "}
            would be the better choice and there would be nothing to demo.
          </p>
          <p>
            Both versions below are a real <code>&lt;table&gt;</code> with{" "}
            <code>role=&quot;grid&quot;</code>, and the markup looks much the
            same. The difference is whether anyone wrote the keyboard behaviour
            that the role promises.
          </p>
        </>
      }
      steps={[
        <>
          Press <kbd>Tab</kbd> to move into the sheet. Where does focus land?
        </>,
        <>
          Use the arrow keys to reach <strong>In stock</strong> for the Cork
          coaster.
        </>,
        <>
          Press <kbd>Enter</kbd> or <kbd>F2</kbd>, type <kbd>25</kbd> and press{" "}
          <kbd>Enter</kbd>.
        </>,
        <>
          Open another number, change it, and press <kbd>Escape</kbd>. Is the
          old number back?
        </>,
        <>
          Press <kbd>Tab</kbd> until you reach <strong>Save count</strong>, and
          count the presses.
        </>,
      ]}
      versions={[
        {
          id: "grid",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                <code>role=&quot;grid&quot;</code> on a real{" "}
                <code>&lt;table&gt;</code>, with the keyboard model to match.
              </strong>{" "}
              One cell is in the Tab order at a time. Arrow keys move between
              cells, <kbd>Enter</kbd> or <kbd>F2</kbd> opens an editor, and{" "}
              <kbd>Escape</kbd> always gets you out of it.
            </>
          ),
          stage: <GridStage />,
          keyboard: [
            <>
              The arrow keys move one cell at a time and stop at the edges.{" "}
              <kbd>Home</kbd> and <kbd>End</kbd> go to the ends of the row,{" "}
              <kbd>Page Up</kbd> and <kbd>Page Down</kbd> jump three rows, and{" "}
              <kbd>Ctrl</kbd> + <kbd>Home</kbd> and <kbd>Ctrl</kbd> +{" "}
              <kbd>End</kbd> go to the first and last cells.
            </>,
            <>
              <kbd>Enter</kbd> saves an edit and moves down, ready for the next
              count. <kbd>F2</kbd> saves and stays. <kbd>Escape</kbd> puts the old number back and returns
              focus to the same cell.
            </>,
            <>
              While the editor is open the arrow keys belong to the text, not
              the grid.
            </>,
            <>
              One <kbd>Tab</kbd> leaves the grid, and <kbd>Shift</kbd> +{" "}
              <kbd>Tab</kbd> brings you back to the cell you left.
            </>,
          ],
          screenReader: [
            <>
              On entry you typically hear the grid&apos;s name, its size and the
              first cell.
            </>,
            <>
              Moving between cells announces the content, typically with the
              column or row header that changed. The headers are real{" "}
              <code>&lt;th&gt;</code> elements, so that needs no extra ARIA.
            </>,
            <>
              The editor has its own name, &ldquo;In stock, Cork coaster&rdquo;.
              Text that is not a whole number is announced as an error and the
              editor stays open.
            </>,
          ],
          note: (
            <>
              <strong>Why bother with a grid?</strong> This sheet has sixteen
              cells, and a plain table with a labelled input in each editable
              cell would also be accessible. The grid earns its cost as the
              sheet grows, because getting past it takes one Tab whether it has
              sixteen cells or sixteen hundred.
            </>
          ),
        },
        {
          id: "role-only",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                The role without the behaviour, broken on purpose.
              </strong>{" "}
              It has <code>role=&quot;grid&quot;</code> and{" "}
              <code>tabindex=&quot;0&quot;</code> on every cell, and a
              double-click opens the editor. Nobody wired up the keys. It runs
              in a sandboxed frame.
            </>
          ),
          stage: <BrokenGridStage />,
          keyboard: [
            <>
              All sixteen cells are Tab stops, so that is sixteen presses
              between the top of the sheet and <strong>Save count</strong>.
            </>,
            <>
              The arrow keys do not move focus, so you cannot go straight down a
              column. Up and Down scroll the whole page away instead.
            </>,
            <>
              <kbd>Enter</kbd> and <kbd>F2</kbd> do nothing. The editor opens
              only on a double-click, so without a mouse every number is read
              only.
            </>,
            <>
              Open an editor with a double-click and <kbd>Escape</kbd> does not
              cancel it. <kbd>Enter</kbd> saves, but drops focus to the page
              itself.
            </>,
          ],
          screenReader: [
            <>
              The table is announced as a grid, so a screen reader typically
              hands the arrow keys over to the page. The page ignores them.
            </>,
            <>
              That makes it worse than a plain table, where the screen
              reader&apos;s own table commands would have worked from the start.
            </>,
            <>
              Nothing separates the numbers you can edit from the cells you
              cannot. There is no <code>aria-readonly</code>, and the only hint
              asks for a double-click.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations, and a quick code review could miss it too. The roles
              are valid, the headers are right and every cell can take focus. A role
              is a promise about behaviour, and only{" "}
              <a href="#testing" className={demoLink}>
                pressing the keys
              </a>{" "}
              shows whether it was kept.
            </>
          ),
        },
      ]}
    />
  )
}

const COLUMNS = ["Item", "Aisle", "In stock", "Target"]
const FIRST_EDITABLE = 2
/** How far Page Up and Page Down go. A real grid would use the rows in view. */
const PAGE = 3
const STOCK = [
  ["Blue mug", "B2", "12", "20"],
  ["Cork coaster", "B4", "30", "40"],
  ["Glass jar", "C1", "8", "15"],
  ["Oak tray", "D3", "5", "10"],
]

/* ------------------------------------------------------------------------ */
/* Built right: role="grid" on a table, roving tabindex, edit mode.          */
/* ------------------------------------------------------------------------ */

type Position = readonly [row: number, column: number]

function GridStage() {
  const log = useDemoLog()
  const tableRef = useRef<HTMLTableElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // True while a key press is closing the editor, so its blur is not a second save.
  const closing = useRef(false)
  const wasFocused = useRef(false)
  const [rows, setRows] = useState(STOCK)
  const [[activeRow, activeColumn], setActive] = useState<Position>([0, 0])
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState("")
  const [status, setStatus] = useState("")
  const baseId = useId()
  const labelId = `${baseId}-label`
  const hintId = `${baseId}-hint`
  const errorId = `${baseId}-error`

  /** Row 0 of the table is the header row. */
  const cellAt = ([r, c]: Position) => (r < 0 ? undefined : tableRef.current?.rows[r + 1]?.cells[c])

  /** Read back from the DOM, so the log shows the real state. */
  const describeCell = (cell: Element | null | undefined) => {
    if (!(cell instanceof HTMLTableCellElement)) return describeElement(cell ?? null)
    const row = cell.parentElement as HTMLTableRowElement
    const header = tableRef.current?.rows[0].cells[cell.cellIndex].textContent
    const readOnly = cell.getAttribute("aria-readonly") === "true" ? ", read-only" : ""
    return cell.cellIndex === 0
      ? `“${cell.textContent}” under ${header}${readOnly}`
      : `“${cell.textContent}” under ${header}, ${row.cells[0].textContent}${readOnly}`
  }

  /** Focusing a cell also makes it the Tab stop: see onFocus on the table. */
  const moveTo = (next: Position, key: string) => {
    const cell = cellAt(next)
    if (!cell) {
      log(`${key}: this is the edge of the grid, so focus stayed on ${describeCell(document.activeElement)}.`)
      return
    }
    cell.focus()
    log(`${key}: focus is on ${describeCell(document.activeElement)}.`)
  }

  const openEditor = (at: Position, how: string) => {
    if (at[1] < FIRST_EDITABLE) {
      log(`${how}: ${describeCell(cellAt(at))}, so there is nothing to open.`)
      return
    }
    flushSync(() => {
      setActive(at)
      setEditing(true)
      setStatus("")
    })
    inputRef.current?.focus()
    inputRef.current?.select()
    log(`${how} opened the editor. Focus is in the ${describeElement(document.activeElement)}, and the arrow keys now belong to it.`)
  }

  /** Stores the typed number. False if it is not a whole number. */
  const store = () => {
    const typed = inputRef.current?.value.trim() ?? ""
    if (!/^\d{1,4}$/.test(typed)) return false
    setRows((all) => all.map((row, r) => (r === activeRow ? row.map((v, c) => (c === activeColumn ? typed : v)) : row)))
    return true
  }

  const leaveEditor = (target: Position) => {
    // Focus moves first, so it is never left on an input that has just been removed.
    closing.current = true
    cellAt(target)?.focus()
    flushSync(() => {
      setEditing(false)
      setError("")
    })
    closing.current = false
  }

  const onEditorKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 229 is how Safari marks the Enter that ends an input method composition.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    const here: Position = [activeRow, activeColumn]
    if (event.key === "Escape") {
      leaveEditor(here)
      log(`Escape cancelled the edit. Focus is back on ${describeCell(document.activeElement)}.`)
    } else if (event.key === "Enter" || event.key === "F2") {
      const typed = event.currentTarget.value
      if (store()) {
        leaveEditor(event.key === "Enter" && activeRow + 1 < rows.length ? [activeRow + 1, activeColumn] : here)
        log(`${event.key} saved “${cellAt(here)?.textContent}”. Focus is on ${describeCell(document.activeElement)}.`)
      } else {
        setError("Enter a whole number from 0 to 9999, or press Escape to cancel.")
        log(`${event.key}: “${typed}” is not a whole number, so the editor stayed open with aria-invalid and an error message.`)
      }
    } else {
      return
    }
    event.preventDefault()
  }

  const onEditorBlur = (event: FocusEvent<HTMLInputElement>) => {
    // Still the active element means the whole window lost focus, not the editor.
    if (closing.current || document.activeElement === event.target) return
    const saved = store()
    setEditing(false)
    setError("")
    log(`Focus left the editor, which ${saved ? "saved the number" : "put the old number back"} and closed.`)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (editing || event.altKey || event.metaKey) return
    // Ctrl only means something to the grid with Home and End. The rest is the browser's.
    if (event.ctrlKey && event.key !== "Home" && event.key !== "End") return
    const lastColumn = COLUMNS.length - 1
    const lastRow = rows.length - 1
    switch (event.key) {
      case "ArrowRight":
        moveTo([activeRow, activeColumn + 1], "Right Arrow")
        break
      case "ArrowLeft":
        moveTo([activeRow, activeColumn - 1], "Left Arrow")
        break
      case "ArrowDown":
        moveTo([activeRow + 1, activeColumn], "Down Arrow")
        break
      case "ArrowUp":
        moveTo([activeRow - 1, activeColumn], "Up Arrow")
        break
      case "Home":
        moveTo([event.ctrlKey ? 0 : activeRow, 0], event.ctrlKey ? "Ctrl + Home" : "Home")
        break
      case "End":
        moveTo([event.ctrlKey ? lastRow : activeRow, lastColumn], event.ctrlKey ? "Ctrl + End" : "End")
        break
      case "PageUp":
        moveTo([activeRow === 0 ? -1 : Math.max(0, activeRow - PAGE), activeColumn], "Page Up")
        break
      case "PageDown":
        moveTo([activeRow === lastRow ? rows.length : Math.min(lastRow, activeRow + PAGE), activeColumn], "Page Down")
        break
      case "Enter":
      case "F2":
        openEditor([activeRow, activeColumn], event.key)
        break
      default:
        return
    }
    event.preventDefault() // stop these keys scrolling the page
  }

  const onFocus = (event: FocusEvent<HTMLTableElement>) => {
    const cell = event.target
    if (!(cell instanceof HTMLTableCellElement)) return
    setActive([(cell.parentElement as HTMLTableRowElement).rowIndex - 1, cell.cellIndex])
    if (!event.currentTarget.contains(event.relatedTarget)) {
      log(`Focus entered the grid on ${describeCell(cell)}. It is the grid's only Tab stop.`)
    }
  }

  const onBlur = (event: FocusEvent<HTMLTableElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      log(`Focus left the grid in one step, for the ${describeElement(event.relatedTarget)}.`)
    }
  }

  return (
    <ExamplePage className="p-3 sm:p-5">
      <p id={labelId} className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
        Stock count
      </p>
      <p id={hintId} className="text-sm text-muted-foreground">
        Press Enter, F2 or double-click to edit a number. Escape cancels.
      </p>
      <table
        ref={tableRef}
        role="grid"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        className="mt-3 w-full max-w-xl table-fixed border-collapse text-sm"
      >
        <thead>
          <tr>
            {COLUMNS.map((column, c) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  "border border-slate-500 bg-slate-100 px-1.5 py-2 text-left text-xs font-semibold dark:border-slate-500 dark:bg-slate-800 sm:px-3 sm:text-sm",
                  c === 0 && "w-[34%]",
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={row[0]}>
              {row.map((value, c) => {
                const isActive = r === activeRow && c === activeColumn
                const isEditing = isActive && editing
                const editable = c >= FIRST_EDITABLE
                const Cell = c === 0 ? "th" : "td"
                return (
                  <Cell
                    key={COLUMNS[c]}
                    scope={c === 0 ? "row" : undefined}
                    tabIndex={isActive && !isEditing ? 0 : -1}
                    aria-readonly={!editable}
                    onMouseDown={(event) => {
                      wasFocused.current = document.activeElement === event.currentTarget
                    }}
                    // A second click or tap on a cell opens it, so touch users are not left out.
                    // detail is 0 for a click sent by assistive technology, which opens it at once.
                    onClick={(event) => {
                      if (!editable || isEditing) return
                      if (wasFocused.current || event.detail === 0) openEditor([r, c], "A click on the current cell")
                    }}
                    className={cn(
                      "h-11 border border-slate-500 p-0 text-left font-normal",
                      "focus:outline focus:outline-[3px] focus:-outline-offset-2 focus:outline-blue-600 dark:focus:outline-blue-400",
                      c === 0 && "font-medium",
                      editable ? "cursor-cell" : "bg-slate-50 dark:bg-slate-900",
                    )}
                  >
                    {isEditing ? (
                      <input
                        ref={inputRef}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        size={1}
                        aria-label={`${COLUMNS[c]}, ${row[0]}`}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? errorId : undefined}
                        defaultValue={value}
                        onKeyDown={onEditorKeyDown}
                        onBlur={onEditorBlur}
                        className="block h-[2.625rem] w-full min-w-0 bg-white px-1.5 text-sm text-slate-900 outline outline-[3px] -outline-offset-2 outline-blue-600 dark:bg-slate-950 dark:text-slate-100 dark:outline-blue-400 sm:px-3"
                      />
                    ) : (
                      <span className="flex items-center justify-between gap-1 px-1.5 sm:px-3">
                        {value}
                        {editable ? (
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        ) : null}
                      </span>
                    )}
                  </Cell>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Two lines are reserved, so an error does not push the button down. */}
      <p id={errorId} role="alert" className="mt-2 min-h-10 text-sm font-medium text-red-800 dark:text-red-300">
        {error}
      </p>
      <Button
        type="button"
        className="mt-1"
        onClick={() => setStatus(`Saved. ${rows.filter((row) => Number(row[2]) < Number(row[3])).length} items are below target.`)}
      >
        Save count
      </Button>
      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </p>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the grid role with none of the keyboard behaviour.     */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3 id="title">Stock count</h3>
  <p class="muted">Double-click a number to edit it.</p>
  <!-- The common broken grid: the role and tabindex="0" on every cell, and no key handling. -->
  <table role="grid" aria-labelledby="title" id="grid">
    <thead><tr>${COLUMNS.map((column) => `<th scope="col">${column}</th>`).join("")}</tr></thead>
    <tbody>${STOCK.map(
      (row) =>
        `<tr>${row
          .map((value, c) =>
            c === 0
              ? `<th scope="row" tabindex="0">${value}</th>`
              : `<td tabindex="0"${c >= FIRST_EDITABLE ? ' class="edit"' : ""}>${value}</td>`,
          )
          .join("")}</tr>`,
    ).join("")}</tbody>
  </table>
  <button type="button" class="btn primary" id="save">Save count</button>
  <p id="saved"></p>
</div>
`

const BROKEN_CSS = `
.page { padding: 16px 12px; }
@media (min-width: 480px) { .page { padding: 20px; } }
table { width: 100%; max-width: 36rem; table-layout: fixed; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
th, td { height: 44px; padding: 0 6px; border: 1px solid var(--control); text-align: left; font-weight: 400; }
thead th { font-size: 12px; font-weight: 600; background: var(--surface); }
thead th:first-child { width: 34%; }
@media (min-width: 480px) { th, td { padding: 0 12px; } thead th { font-size: 14px; } }
th:focus-visible, td:focus-visible { outline-offset: -2px; }
td input:not([type="checkbox"]) { margin: 0; padding: 4px; min-width: 0; }
`

const BROKEN_SCRIPT = `
(function () {
  var grid = document.getElementById("grid");
  var cells = Array.prototype.slice.call(grid.querySelectorAll("[tabindex]"));
  var names = { ArrowRight: "Right Arrow", ArrowLeft: "Left Arrow", ArrowDown: "Down Arrow", ArrowUp: "Up Arrow", Home: "Home", End: "End" };

  function heading(cell) { return grid.rows[0].cells[cell.cellIndex].textContent; }
  function rowName(cell) { return cell.parentNode.cells[0].textContent; }
  function where(cell) {
    return "\\u201c" + cell.textContent + "\\u201d under " + heading(cell) + (cell.cellIndex ? ", " + rowName(cell) : "");
  }

  document.addEventListener("focusin", function (event) {
    var stop = cells.indexOf(event.target) + 1;
    demoLog(stop
      ? "Tab stop " + stop + " of " + cells.length + " in the grid: " + where(event.target) + "."
      : "Focus is on the " + demoDescribe(event.target) + ".");
  });

  grid.addEventListener("keydown", function (event) {
    if (event.target.tagName === "INPUT") {
      if (event.key === "Escape") demoLog("Escape: nothing happened. The editor is still open with your change in it.");
      if (event.key === "Enter") event.target.blur();
      return;
    }
    if (names[event.key]) {
      demoLog(names[event.key] + ": focus did not move. It is still on " + where(document.activeElement) + ".");
    } else if (event.key === "Enter" || event.key === "F2") {
      demoLog(event.key + ": nothing opened. The editor only listens for a double-click.");
    }
  });

  grid.addEventListener("dblclick", function (event) {
    var cell = event.target.closest("td.edit");
    if (!cell || cell.querySelector("input")) return;
    var input = document.createElement("input");
    input.type = "text";
    input.value = cell.textContent;
    input.setAttribute("aria-label", heading(cell) + ", " + rowName(cell));
    cell.textContent = "";
    cell.appendChild(input);
    input.addEventListener("blur", function () {
      cell.textContent = input.value;
      setTimeout(function () {
        demoLog("The editor closed and saved \\u201c" + cell.textContent + "\\u201d. Focus is on " + demoDescribe(document.activeElement) + ".");
      }, 0);
    });
    input.focus();
    input.select();
  });

  document.getElementById("save").addEventListener("click", function () {
    document.getElementById("saved").textContent = "Saved.";
  });
})();
`

function BrokenGridStage() {
  return (
    <BrokenExample title="Broken stock grid example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={420} />
  )
}
