"use client"

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { Check, ChevronRight, FileText, Folder, FolderOpen } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/accessible-tree-view: a single-select file tree with
 * the roving tabindex and Right/Left logic from the guide's sections 5 and 6,
 * against nested lists with clickable div folders, run in a sandboxed frame.
 */
export function TreeViewDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same File Tree, Built Two Ways"
      intro={
        <>
          <p>
            Here is one small file picker, built twice: as the{" "}
            <code>role=&quot;tree&quot;</code> this guide describes, with the{" "}
            <a href="#right-left-arrow-logic" className={demoLink}>
              Right and Left Arrow logic from section 6
            </a>
            , and as the nested list with clickable folders that ships in its
            place. Your task is the same in both: attach{" "}
            <strong className="text-slate-900 dark:text-white">Lease.pdf</strong>
            , which is two folders down.
          </p>
          <p>
            The log beside each example reads back the focused node&apos;s
            level, position and expanded state, which is what a screen reader
            has to work with.
          </p>
        </>
      }
      steps={[
        <>
          Press <kbd>Tab</kbd> to move into the files. Where does focus land?
        </>,
        <>
          Press <kbd>Right Arrow</kbd> to open <strong>Documents</strong>, then{" "}
          <kbd>Right Arrow</kbd> again to step inside.
        </>,
        <>
          Open <strong>Contracts</strong> the same way, move to{" "}
          <strong>Lease.pdf</strong> and press <kbd>Enter</kbd>.
        </>,
        <>
          Press <kbd>Left Arrow</kbd> until you are back at the top with
          everything closed.
        </>,
        <>
          Type <kbd>r</kbd> to jump to <strong>Readme.txt</strong>.
        </>,
        <>
          Press <kbd>Tab</kbd> to reach <strong>Attach file</strong>.
        </>,
      ]}
      versions={[
        {
          id: "tree",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                <code>role=&quot;tree&quot;</code> with roving tabindex.
              </strong>{" "}
              One node is in the Tab order at a time. Folders carry{" "}
              <code>aria-expanded</code>, every node carries its level and
              position, and the arrow keys do the rest.
            </>
          ),
          stage: <TreeStage />,
          keyboard: [
            <>
              <kbd>Right Arrow</kbd> opens a closed folder and leaves focus on
              it. Pressed again, it steps to the first child. On a file it does
              nothing.
            </>,
            <>
              <kbd>Left Arrow</kbd> closes an open folder. On a file or a closed
              folder it steps out to the parent, so it always gets you back to
              the top.
            </>,
            <>
              Up, Down, <kbd>Home</kbd>, <kbd>End</kbd> and type-ahead move
              through the visible nodes only. <kbd>Enter</kbd> chooses a file, or
              opens and closes a folder.
            </>,
            <>
              One <kbd>Tab</kbd> leaves the tree, however many folders are open.
            </>,
          ],
          screenReader: [
            <>
              On entry you typically hear the tree&apos;s name, then
              &ldquo;Documents, collapsed, level 1, 1 of 3&rdquo;, in an order
              that varies by screen reader.
            </>,
            <>
              Opening a folder announces &ldquo;expanded&rdquo;. Stepping into
              it announces the new level and position, the spoken version of the
              indent.
            </>,
            <>
              The selected file is announced as selected, because the state is{" "}
              <code>aria-selected</code> as well as a tick and bold text.
            </>,
          ],
          note: (
            <>
              <strong>Would a tree be right for your page?</strong> It is here,
              because you pick a file and stay put. If these rows were links to
              pages, the better build would be{" "}
              <a href="#decision" className={demoLink}>
                a nested list of links
              </a>{" "}
              with a button to open each section, and none of these keys.
            </>
          ),
        },
        {
          id: "clickable-folders",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                Nested lists with clickable <code>&lt;div&gt;</code> folders,
                broken on purpose.
              </strong>{" "}
              The files are real buttons. The folders that hide them only
              respond to a click. It runs in a sandboxed frame.
            </>
          ),
          stage: <BrokenTreeStage />,
          keyboard: [
            <>
              Focus skips both folders and lands on <strong>Readme.txt</strong>,
              the only file that is not inside one.
            </>,
            <>
              No key opens a folder, so five of the six files, including
              Lease.pdf, cannot be reached. The task cannot be finished.
            </>,
            <>
              Open every folder with a mouse and the problem flips: each file is
              now its own Tab stop, and Up and Down only scroll the page.
            </>,
          ],
          screenReader: [
            <>
              Folders typically read as list items with plain text. No role says
              they can be operated, and nothing says they are closed.
            </>,
            <>
              If you do find a way to click one, nothing is announced. The
              change is a class name and a rotated arrow.
            </>,
            <>
              The chosen file is only a background tint, so it is never
              announced as selected.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations, with the folders closed or open. The lists are valid
              and the buttons have names. A scanner cannot tell that a{" "}
              <code>&lt;div&gt;</code> was supposed to open something, which is
              why{" "}
              <a href="#testing" className={demoLink}>
                the testing section
              </a>{" "}
              is keyboard first.
            </>
          ),
        },
      ]}
    />
  )
}

interface FileNode {
  label: string
  children?: FileNode[]
}

const FILES: FileNode[] = [
  {
    label: "Documents",
    children: [
      { label: "Contracts", children: [{ label: "Lease.pdf" }, { label: "Supplier.pdf" }] },
      { label: "Resume.pdf" },
    ],
  },
  { label: "Photos", children: [{ label: "Office.jpg" }, { label: "Team.jpg" }] },
  { label: "Readme.txt" },
]

/* ------------------------------------------------------------------------ */
/* Built right: role="tree", roving tabindex, Right and Left Arrow logic.    */
/* ------------------------------------------------------------------------ */

const isFolder = (node: Element) => node.hasAttribute("aria-expanded")
const isOpen = (node: Element) => node.getAttribute("aria-expanded") === "true"
const labelOf = (node: Element | null | undefined) => node?.getAttribute("data-node") ?? ""

/** Read back from the DOM, so the log shows the real state. */
function describeNode(node: Element | null) {
  if (!node) return "nothing"
  const position = `level ${node.getAttribute("aria-level")}, ${node.getAttribute("aria-posinset")} of ${node.getAttribute("aria-setsize")}`
  const state = isFolder(node) ? (isOpen(node) ? ", expanded" : ", collapsed") : ""
  return `“${labelOf(node)}”, ${position}${state}`
}

function TreeStage() {
  const log = useDemoLog()
  const treeRef = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: "", at: 0 })
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const [selected, setSelected] = useState("")
  const [tabbable, setTabbable] = useState(FILES[0].label)
  const [status, setStatus] = useState("")
  const baseId = useId()

  /** Collapsed branches are not rendered, so every treeitem in the DOM is visible. */
  const visibleNodes = () => [...(treeRef.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])]

  /** Focusing a node also makes it the Tab stop: see onFocus on the tree. */
  const focusNode = (node: HTMLElement | null | undefined, why: string) => {
    if (!node) return
    node.focus()
    log(`${why}: focus is on ${describeNode(document.activeElement)}.`)
  }

  const setOpen = (node: HTMLElement, open: boolean, how: string) => {
    // Never leave focus on a node that is about to disappear.
    if (!open && node !== document.activeElement && node.contains(document.activeElement)) node.focus()
    if (!open && node.querySelector('[tabindex="0"]')) setTabbable(labelOf(node))
    const next = new Set(expanded)
    if (open) next.add(labelOf(node))
    else next.delete(labelOf(node))
    flushSync(() => setExpanded(next))
    log(
      `${how} ${open ? "opened" : "closed"} “${labelOf(node)}”: aria-expanded is now “${node.getAttribute("aria-expanded")}”. Focus is on “${labelOf(document.activeElement)}”.`,
    )
  }

  const select = (node: HTMLElement, how: string, toggle = false) => {
    const label = labelOf(node)
    if (isFolder(node)) {
      log(`${how}: “${label}” is a folder, and only files can be attached.`)
      return
    }
    flushSync(() => {
      setSelected(toggle && selected === label ? "" : label)
      setStatus("")
    })
    log(`${how} on “${label}”: aria-selected is now “${node.getAttribute("aria-selected")}”.`)
  }

  /** Enter or a click: a folder opens or closes, a file is chosen. */
  const activate = (node: HTMLElement, how: string) => {
    if (isFolder(node)) setOpen(node, !isOpen(node), how)
    else select(node, how)
  }

  const typeAhead = (character: string, now: number, node: HTMLElement) => {
    const text = now - typed.current.at < 700 ? typed.current.text + character : character
    typed.current = { text, at: now }
    const query = [...text].every((c) => c === text[0]) ? text[0] : text
    const nodes = visibleNodes()
    const start = nodes.indexOf(node) + (query.length === 1 ? 1 : 0)
    const match = [...nodes.slice(start), ...nodes.slice(0, start)].find((n) =>
      labelOf(n).toLowerCase().startsWith(query),
    )
    if (match) focusNode(match, `Typed “${query}”`)
    else log(`Typed “${query}”: no visible node starts with that, so focus stayed put.`)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const node = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')
    if (!node || event.ctrlKey || event.metaKey || event.altKey) return
    const nodes = visibleNodes()
    const index = nodes.indexOf(node)

    switch (event.key) {
      case "ArrowDown":
        focusNode(nodes[index + 1], "Down Arrow")
        break
      case "ArrowUp":
        focusNode(nodes[index - 1], "Up Arrow")
        break
      case "ArrowRight":
        if (!isFolder(node)) log(`Right Arrow: “${labelOf(node)}” is a file, so there is nothing to open.`)
        else if (!isOpen(node)) setOpen(node, true, "Right Arrow")
        else focusNode(nodes[index + 1], "Right Arrow, folder already open")
        break
      case "ArrowLeft": {
        const parent = node.parentElement?.closest<HTMLElement>('[role="treeitem"]')
        if (isFolder(node) && isOpen(node)) setOpen(node, false, "Left Arrow")
        else if (parent) focusNode(parent, "Left Arrow, stepping out to the parent")
        else log(`Left Arrow: “${labelOf(node)}” is at the top level with nothing to close.`)
        break
      }
      case "Home":
        focusNode(nodes[0], "Home")
        break
      case "End":
        focusNode(nodes[nodes.length - 1], "End")
        break
      case "Enter":
        activate(node, "Enter")
        break
      case " ":
        select(node, "Space", true)
        break
      default:
        if (event.key.length !== 1) return
        typeAhead(event.key.toLowerCase(), event.timeStamp, node)
    }
    event.preventDefault() // stop the arrows, Home, End and Space scrolling the page
  }

  const onFocus = (event: FocusEvent<HTMLUListElement>) => {
    setTabbable(labelOf(event.target))
    if (!event.currentTarget.contains(event.relatedTarget)) {
      log(`Focus entered the tree on ${describeNode(event.target)}. It is the tree's only Tab stop.`)
    }
  }

  const onBlur = (event: FocusEvent<HTMLUListElement>) => {
    // Still the active element means the window lost focus, not the tree.
    if (document.activeElement === event.target || event.currentTarget.contains(event.relatedTarget)) return
    // Next time, focus enters on the chosen file, or on the first node if there is none.
    // A chosen file in a closed folder cannot take focus, so then the last node keeps it.
    if (!selected) setTabbable(FILES[0].label)
    else if (visibleNodes().some((node) => labelOf(node) === selected)) setTabbable(selected)
    if (event.relatedTarget) log(`Focus left the tree in one step, for the ${describeElement(event.relatedTarget)}.`)
  }

  const renderNodes = (nodes: FileNode[], level: number) =>
    nodes.map(({ label, children }, i) => {
      const open = children ? expanded.has(label) : undefined
      const Icon = children ? (open ? FolderOpen : Folder) : FileText
      const labelId = `${baseId}-${label}`
      return (
        <li
          key={label}
          role="treeitem"
          data-node={label}
          // Without this, an open folder's name would include everything inside it.
          aria-labelledby={labelId}
          aria-expanded={open}
          // Only files can be chosen, so folders have no aria-selected at all.
          aria-selected={children ? undefined : selected === label}
          aria-level={level}
          aria-posinset={i + 1}
          aria-setsize={nodes.length}
          tabIndex={label === tabbable ? 0 : -1}
          // On the treeitem itself, because that is what assistive technology clicks.
          onClick={(event) => {
            event.stopPropagation()
            event.currentTarget.focus()
            activate(event.currentTarget, "A click")
          }}
          // The ring goes on the node's own row, not around its open children.
          className="focus:outline-none [&:focus>div]:outline [&:focus>div]:outline-[3px] [&:focus>div]:-outline-offset-2 [&:focus>div]:outline-blue-600 dark:[&:focus>div]:outline-blue-400"
        >
          <div
            className={cn(
              "flex min-h-9 cursor-pointer items-center gap-2 rounded pr-3 text-sm",
              selected === label && "bg-slate-100 font-semibold dark:bg-slate-800",
            )}
          >
            {children ? (
              <span aria-hidden="true" className="inline-flex w-8 shrink-0 items-center justify-center">
                <ChevronRight className={cn("h-4 w-4 motion-safe:transition-transform", open && "rotate-90")} />
              </span>
            ) : (
              <span aria-hidden="true" className="w-8 shrink-0" />
            )}
            <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400" />
            <span id={labelId}>{label}</span>
            {selected === label ? <Check aria-hidden="true" className="ml-auto h-4 w-4 shrink-0" strokeWidth={3} /> : null}
          </div>
          {open && children ? (
            <ul role="group" onClick={(event) => event.stopPropagation()} className="pl-5">
              {renderNodes(children, level + 1)}
            </ul>
          ) : null}
        </li>
      )
    })

  return (
    <ExamplePage className="min-h-[33.5rem]">
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">New message</p>
      <p id={baseId} className="mt-3 text-sm font-medium">
        Choose a file to attach
      </p>
      <ul
        ref={treeRef}
        role="tree"
        aria-labelledby={baseId}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        className="mt-1 max-w-sm rounded-md border border-slate-500 p-1 dark:border-slate-400"
      >
        {renderNodes(FILES, 1)}
      </ul>
      <Button
        type="button"
        className="mt-4"
        onClick={() =>
          setStatus(selected ? `${selected} is attached.` : "Choose a file first.")
        }
      >
        Attach file
      </Button>
      <p role="status" className="mt-3 min-h-5 text-sm font-medium">
        {status}
      </p>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: nested lists, div folders, no keyboard.                */
/* ------------------------------------------------------------------------ */

const brokenList = (nodes: FileNode[], nested = false): string =>
  `<ul${nested ? " hidden" : ' class="files" id="files"'}>${nodes
    .map(({ label, children }) =>
      children
        ? `<li><div class="row folder"><span class="arrow" aria-hidden="true"></span>${label}</div>${brokenList(children, true)}</li>`
        : `<li><button type="button" class="row file">${label}</button></li>`,
    )
    .join("")}</ul>`

const BROKEN_BODY = `
<div class="page">
  <h3>New message</h3>
  <div class="list-label">Choose a file to attach</div>
  <!-- The common broken tree: the files are buttons, the folders are clickable divs. -->
  ${brokenList(FILES)}
  <button type="button" class="btn primary" id="attach">Attach file</button>
  <p id="attached"></p>
</div>
`

const BROKEN_CSS = `
.page { min-height: 33.5rem; }
.list-label { margin-top: 12px; font-size: 14px; font-weight: 600; }
.files { max-width: 24rem; margin: 4px 0 16px; padding: 4px; border: 1px solid var(--control); border-radius: 6px; }
ul { list-style: none; margin: 0; padding: 0; }
ul ul { padding-left: 20px; }
.row { display: flex; align-items: center; width: 100%; min-height: 36px; padding: 0 12px 0 32px; border: 0; border-radius: 4px;
  background: none; color: var(--text); font: inherit; font-size: 14px; text-align: left; cursor: pointer; position: relative; }
.row.selected { background: #dbeafe; }
.dark .row.selected { background: #1e3a8a; }
.arrow { position: absolute; left: 12px; width: 7px; height: 7px; border: solid var(--text); border-width: 0 2px 2px 0; transform: rotate(-45deg); }
.folder.open .arrow { transform: rotate(45deg); }
`

const BROKEN_SCRIPT = `
(function () {
  var files = document.getElementById("files");
  var chosen = "";
  var names = { ArrowRight: "Right Arrow", ArrowLeft: "Left Arrow", ArrowDown: "Down Arrow", ArrowUp: "Up Arrow", Home: "Home", End: "End" };

  function quote(el) { return "\\u201c" + el.textContent.trim() + "\\u201d"; }
  function reachable() {
    return Array.prototype.filter.call(files.querySelectorAll(".file"), function (f) { return f.offsetParent; }).length;
  }

  files.addEventListener("click", function (event) {
    var row = event.target.closest(".row");
    if (!row) return;
    if (row.classList.contains("folder")) {
      var open = row.classList.toggle("open");
      row.nextElementSibling.hidden = !open;
      demoLog("A click " + (open ? "opened " : "closed ") + quote(row) + ". Nothing was announced. Tab stops in the list are now: " + reachable() + ".");
    } else {
      Array.prototype.forEach.call(files.querySelectorAll(".selected"), function (r) { r.classList.remove("selected"); });
      row.classList.add("selected");
      chosen = row.textContent;
      demoLog(quote(row) + " was chosen. Its background changed, and nothing else did.");
    }
  });

  document.addEventListener("focusin", function (event) {
    if (!files.contains(event.target)) {
      demoLog("Focus is on the " + demoDescribe(event.target) + ".");
      return;
    }
    var skipped = Array.prototype.filter.call(files.querySelectorAll(".folder"), function (f) { return f.offsetParent; });
    demoLog("Focus is on the " + demoDescribe(event.target) + ". These folders cannot take focus: " + skipped.map(quote).join(", ") + ".");
  });

  document.addEventListener("keydown", function (event) {
    var key = names[event.key] || (/^[a-z]$/i.test(event.key) ? "Typed \\u201c" + event.key + "\\u201d" : "");
    if (key) demoLog(key + ": nothing opened and focus did not move. It is still on the " + demoDescribe(document.activeElement) + ".");
  });

  document.getElementById("attach").addEventListener("click", function () {
    document.getElementById("attached").textContent = chosen ? chosen + " is attached." : "Choose a file first.";
  });
})();
`

function BrokenTreeStage() {
  return (
    <BrokenExample title="Broken file tree example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={536} />
  )
}
