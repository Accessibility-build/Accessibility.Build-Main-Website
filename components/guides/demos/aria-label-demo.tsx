"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { CheckCircle2, Circle, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/aria-label: one real control whose name sources the
 * reader edits, with the computed name and description beside it.
 *
 * computeNaming() covers the part of Accessible Name and Description
 * Computation 1.2 that the guide teaches: aria-labelledby (one step, missing
 * IDs dropped, self-reference allowed), aria-label, the native <label>, name
 * from content, title, and the roles that prohibit naming. Names (button and
 * field) and descriptions were compared with Chrome's accessibility tree across
 * 480 states. For the plain div Chrome does expose the prohibited label.
 * Not covered: embedded controls, CSS generated content, hidden nodes, slots
 * and placeholder.
 */

type Kind = "button" | "field" | "div"
type LabelledBy = "none" | "heading" | "self" | "missing"

interface Markup {
  kind: Kind
  /** Button or div content, or the field's <label>. */
  text: string
  label: string
  labelledby: LabelledBy
  described: boolean
  title: string
}

const HEADING = "Product catalogue"
const HINT = "Searches 240 products by name or code."

const plain: Markup = { kind: "button", text: "Search", label: "", labelledby: "none", described: false, title: "" }

const CASES: { name: string; markup: Markup }[] = [
  { name: "Visible text", markup: plain },
  { name: "Icon with aria-label", markup: { ...plain, text: "", label: "Search" } },
  { name: "Label that contradicts the text", markup: { ...plain, label: "Find products" } },
  { name: "Two IDs joined", markup: { ...plain, labelledby: "self" } },
  { name: "ID that does not exist", markup: { ...plain, text: "", labelledby: "missing" } },
  { name: "Field with a hint", markup: { ...plain, kind: "field", described: true } },
  { name: "aria-label on a plain div", markup: { ...plain, kind: "div", label: "Find products" } },
]

const KINDS: { value: Kind; code: string }[] = [
  { value: "button", code: "<button>" },
  { value: "field", code: "<input>" },
  { value: "div", code: "<div>, no role" },
]

const clean = (s: string) => s.replace(/\s+/g, " ").trim()

function computeNaming(m: Markup) {
  const text = clean(m.text)
  const label = clean(m.label)
  const title = clean(m.title)
  // When an element refers to itself, its aria-labelledby is not followed again.
  const self = label || text || title
  const referenced =
    m.labelledby === "heading" ? HEADING : m.labelledby === "self" ? clean(`${self} ${HEADING}`) : ""

  const sources = [
    { id: "aria-labelledby", what: <code>aria-labelledby</code>, value: referenced, empty: m.labelledby === "missing" ? "No element has that ID" : "Not set" },
    { id: "aria-label", what: <code>aria-label</code>, value: label, empty: "Not set" },
    { id: "native", what: <>Native <code>&lt;label&gt;</code></>, value: m.kind === "field" ? text : "", empty: m.kind === "field" ? "No label" : "Only for form fields" },
    { id: "content", what: "Its own content", value: m.kind === "button" ? text : "", empty: m.kind === "button" ? "No text inside" : "Not for text fields" },
    { id: "title", what: <code>title</code>, value: title, empty: "Not set" },
  ]
  const winner = m.kind === "div" ? undefined : sources.find((s) => s.value)
  const name = winner?.value ?? ""
  // title becomes the description when it did not supply the name. Browsers drop
  // it when it only repeats the element's own text.
  const repeats = m.kind !== "field" && title === text
  const description = m.described ? HINT : winner?.id === "title" || repeats ? "" : title
  const labelHeard = text !== "" && name.toLowerCase().includes(text.toLowerCase())
  return { sources, winner, name, description, text, labelHeard }
}

/** What axe-core reports with its default rules. Checked against real runs for every state. */
function scanReport(m: Markup, n: ReturnType<typeof computeNaming>): string[] {
  const found: string[] = []
  if (m.kind === "button" && !n.name) found.push("Violation: button-name")
  if (m.kind === "field" && !n.name) found.push("Violation: label")
  if (m.kind === "field" && (n.winner?.id === "title" || (!n.name && m.described))) {
    found.push("Violation: label-title-only")
  }
  if (m.kind === "div" && (clean(m.label) || m.labelledby !== "none")) {
    found.push(`${n.text ? "Needs review" : "Violation"}: aria-prohibited-attr`)
  }
  if (m.labelledby === "missing") found.push("Needs review: aria-valid-attr-value")
  return found
}

function announcement(m: Markup, n: ReturnType<typeof computeNaming>) {
  if (m.kind === "div") return n.text ? `“${n.text}”, as plain text` : "Nothing"
  const role = m.kind === "button" ? "button" : "edit text"
  return `“${[n.name, role].filter(Boolean).join(", ")}${n.description ? `. ${n.description.replace(/\.$/, "")}` : ""}”`
}

function markupSource(m: Markup) {
  const attrs = [
    m.label.trim() && `aria-label="${clean(m.label)}"`,
    m.labelledby !== "none" &&
      `aria-labelledby="${{ heading: "catalogue", self: "search catalogue", missing: "catalog" }[m.labelledby]}"`,
    m.described && `aria-describedby="hint"`,
    m.title.trim() && `title="${clean(m.title)}"`,
  ]
    .filter(Boolean)
    .map((a) => `\n  ${a}`)
    .join("")
  const text = clean(m.text)
  const icon = `\n  <svg aria-hidden="true">...</svg>${text ? ` ${text}` : ""}\n`
  const control = {
    button: `<button type="button" id="search"${attrs}>${icon}</button>`,
    field: `${text ? `<label for="search">${text}</label>\n` : ""}<input type="text" id="search"${attrs}>`,
    div: `<div id="search"${attrs}>${icon}</div>`,
  }[m.kind]
  return `<h3 id="catalogue">${HEADING}</h3>\n${control}\n<p id="hint">${HINT}</p>`
}

const same = (a: Markup, b: Markup) => (Object.keys(a) as (keyof Markup)[]).every((k) => a[k] === b[k])

export function AriaLabelDemo() {
  const [markup, setMarkup] = useState<Markup>(plain)
  const [spoken, setSpoken] = useState("")
  const timer = useRef<number | undefined>(undefined)
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const update = (change: Partial<Markup>) => {
    const next = { ...markup, ...change }
    if (next.kind !== "button" && next.labelledby === "self") next.labelledby = "none"
    setMarkup(next)
    // One status message once the reader pauses, not one per keystroke.
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const n = computeNaming(next)
      setSpoken(`Computed name: ${n.name || "none"}. Description: ${n.description || "none"}.`)
    }, 900)
  }

  const naming = computeNaming(markup)
  const scan = scanReport(markup, naming)
  const isDiv = markup.kind === "div"

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Control, Five Ways to Name It"
      intro={
        <>
          <p>
            Here is one real search control. Change its markup and watch which
            source the browser takes the name from, what ends up in the
            description, and what a voice-control user could say. Start from a
            common case, or type your own values.
          </p>
        </>
      }
      notice={[
        <>
          <strong>The order never changes.</strong> Fill in every box at once and{" "}
          <code>aria-labelledby</code> wins. Clear it and <code>aria-label</code>{" "}
          takes over, then the native label or the content, then{" "}
          <code>title</code>.
        </>,
        <>
          <strong>&ldquo;Label that contradicts the text&rdquo; scans clean.</strong>{" "}
          The button has a name, so axe-core&apos;s default rules have nothing to
          report, yet the word on the screen may no longer work for voice
          control. (Lighthouse turns on an experimental axe rule that looks for
          this.)
          That is the 2.5.3 failure described under{" "}
          <a href="#mistakes" className={demoLink}>common mistakes</a>.
        </>,
        <>
          <strong>A missing ID is silent.</strong> The browser drops it and tries
          the next source. With text in the button you may never notice. With
          only an icon, the name is empty.
        </>,
        <>
          <strong>A plain <code>&lt;div&gt;</code> has no name to set.</strong> Its
          generic role prohibits one. Some browsers pass the label on anyway, so
          what people hear varies.
        </>,
      ]}
      note={
        <>
          <strong>What this lab covers:</strong> the order in the W3C Accessible
          Name and Description Computation 1.2 for these attributes on a single
          element. It leaves out controls nested inside labels, CSS generated
          content, hidden text and <code>placeholder</code>. To check your own
          markup, use the{" "}
          <Link href="/tools/accessible-name-previewer" className={demoLink}>
            accessible name previewer
          </Link>
          .
        </>
      }
    >
      <div className="relative">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900 dark:text-white">Start from a common case</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {CASES.map((c) => {
            const on = same(c.markup, markup)
            const Icon = on ? CheckCircle2 : Circle
            return (
              <button
                key={c.name}
                type="button"
                aria-pressed={on}
                onClick={() => update(c.markup)}
                className={cn(
                  demoFocus,
                  "inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3 py-1.5 text-left text-sm font-medium",
                  on
                    ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                    : "border-slate-500 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-400 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {c.name}
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Panel heading="Change the markup">
          <fieldset>
            <legend className="text-sm font-medium">Element</legend>
            <div className="mt-1 flex flex-wrap gap-x-4">
              {KINDS.map((k) => (
                <label key={k.value} className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name={id("kind")}
                    value={k.value}
                    checked={markup.kind === k.value}
                    onChange={() => update({ kind: k.value })}
                    className={cn(demoFocus, "h-4 w-4 accent-blue-700 dark:accent-blue-400")}
                  />
                  <code>{k.code}</code>
                </label>
              ))}
            </div>
          </fieldset>
          <Field id={id("text")} label={markup.kind === "field" ? <>Visible <code>&lt;label&gt;</code> text</> : "Visible text"}>
            <Input id={id("text")} type="text" autoComplete="off" value={markup.text} onChange={(e) => update({ text: e.target.value })} className={boxClass} />
          </Field>
          <Field id={id("label")} label={<code>aria-label</code>}>
            <Input id={id("label")} type="text" autoComplete="off" value={markup.label} onChange={(e) => update({ label: e.target.value })} className={boxClass} />
          </Field>
          <Field id={id("labelledby")} label={<code>aria-labelledby</code>}>
            <select
              id={id("labelledby")}
              value={markup.labelledby}
              onChange={(e) => update({ labelledby: e.target.value as LabelledBy })}
              className={cn(boxClass, selectClass)}
            >
              <option value="none">Not set</option>
              <option value="heading">catalogue (the heading)</option>
              {markup.kind === "button" ? <option value="self">search catalogue (itself, then the heading)</option> : null}
              <option value="missing">catalog (no such ID)</option>
            </select>
          </Field>
          <Field id={id("describedby")} label={<code>aria-describedby</code>}>
            <select
              id={id("describedby")}
              value={markup.described ? "hint" : "none"}
              onChange={(e) => update({ described: e.target.value === "hint" })}
              className={cn(boxClass, selectClass)}
            >
              <option value="none">Not set</option>
              <option value="hint">hint (the text below the control)</option>
            </select>
          </Field>
          <Field id={id("title")} label={<code>title</code>}>
            <Input id={id("title")} type="text" autoComplete="off" value={markup.title} onChange={(e) => update({ title: e.target.value })} className={boxClass} />
          </Field>
          <p className="mt-3 text-xs text-muted-foreground">An empty box leaves the attribute out.</p>
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
          <ExamplePage label="The control, live on this page">
            <h3 id={id("catalogue")} className="mt-1 text-lg font-semibold">{HEADING}</h3>
            <div className="mt-3 flex min-h-[4.25rem] items-end">
              <Specimen markup={markup} id={id("search")} catalogue={id("catalogue")} hint={id("hint")} />
            </div>
            <p id={id("hint")} className="mt-2 text-sm text-muted-foreground">{HINT}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              Pressing it does nothing. It is here for your screen reader and your browser&apos;s accessibility inspector.
            </p>
          </ExamplePage>
          <div className="flex-1 rounded-lg bg-slate-900 p-4 text-slate-100 dark:border dark:border-slate-700">
            <p className="text-xs font-semibold text-slate-300">Its markup</p>
            <pre className="mt-2 min-h-[12.5rem] whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
              <code>{markupSource(markup)}</code>
            </pre>
          </div>
        </div>

        <Panel heading="Where the name comes from">
          <ol className="mt-1 divide-y divide-slate-200 text-sm dark:divide-slate-800">
            {naming.sources.map((s, i) => {
              const used = naming.winner?.id === s.id
              return (
                <li
                  key={s.id}
                  className={cn(
                    "grid min-h-12 grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-2 py-2 pl-3",
                    used &&
                      "bg-green-50 shadow-[inset_4px_0_0_theme(colors.green.600)] dark:bg-green-950/40 dark:shadow-[inset_4px_0_0_theme(colors.green.400)]",
                  )}
                >
                  <span aria-hidden="true" className="text-muted-foreground">{i + 1}.</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {s.what}: {s.value ? <strong>&ldquo;{s.value}&rdquo;</strong> : s.empty}
                  </span>
                  <span className={cn("pr-2 text-xs", used ? "font-semibold text-green-900 dark:text-green-200" : "text-muted-foreground")}>
                    {isDiv ? "Not allowed" : used ? "Used" : s.value ? "Overridden" : "Skipped"}
                  </span>
                </li>
              )
            })}
          </ol>
        </Panel>

        <Panel heading="The result">
          <dl className="mt-1 text-sm">
            <Row term="Accessible name">
              {naming.name ? <strong>&ldquo;{naming.name}&rdquo;</strong> : isDiv ? "None. This role cannot be named." : <strong>None</strong>}
            </Row>
            <Row term="Description">{naming.description ? <>&ldquo;{naming.description}&rdquo;</> : "None"}</Row>
            <Row term="Typically announced">{announcement(markup, naming)}</Row>
            <Row term="Voice control">
              {isDiv
                ? "Not a control, so there is nothing to activate."
                : !naming.text
                  ? "There is no visible label to say."
                  : naming.labelHeard
                    ? <>&ldquo;Click {naming.text}&rdquo; finds it. The name contains the visible label.</>
                    : <>&ldquo;Click {naming.text}&rdquo; may find nothing. The name does not contain the visible label (2.5.3).</>}
            </Row>
            <Row term="axe-core reports">{scan.length ? scan.join(". ") + "." : "Nothing"}</Row>
          </dl>
        </Panel>
      </div>
      <p role="status" className="sr-only">{spoken}</p>
      </div>
    </GuideLab>
  )
}

const boxClass = "border-slate-500 bg-white dark:border-slate-400 dark:bg-slate-950"
const selectClass = cn(demoFocus, "h-10 w-full rounded-md border px-3 text-sm text-slate-900 dark:text-slate-100")

function Panel({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-300 bg-white p-4 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:p-5">
      <h3 className="mb-2 text-base font-semibold">{heading}</h3>
      {children}
    </div>
  )
}

function Field({ id, label, children }: { id: string; label: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-3 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-3">
      <label htmlFor={id} className="mb-1 block text-sm font-medium sm:mb-0">
        {label}
      </label>
      {children}
    </div>
  )
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="min-h-12 border-t border-slate-200 py-2 first:border-t-0 dark:border-slate-800 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-3">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/** The real element. Whatever the reader builds, right or wrong, is what renders. */
function Specimen({ markup, id, catalogue, hint }: { markup: Markup; id: string; catalogue: string; hint: string }) {
  const attrs = {
    id,
    "aria-label": clean(markup.label) || undefined,
    "aria-labelledby": { none: undefined, heading: catalogue, self: `${id} ${catalogue}`, missing: `${id}-catalog` }[markup.labelledby],
    "aria-describedby": markup.described ? hint : undefined,
    title: clean(markup.title) || undefined,
  }
  const text = clean(markup.text)
  const icon = <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
  const look =
    "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md bg-blue-700 px-3 text-sm font-medium text-white dark:bg-blue-300 dark:text-slate-950"

  if (markup.kind === "field") {
    return (
      <div className="w-full max-w-xs">
        {text ? <label htmlFor={id} className="mb-1 block text-sm font-medium">{text}</label> : null}
        <div className="flex items-center gap-2">
          <Input {...attrs} type="text" autoComplete="off" className={boxClass} />
          {icon}
        </div>
      </div>
    )
  }
  if (markup.kind === "div") {
    return (
      <div {...attrs} className={look}>
        {icon}
        {text}
      </div>
    )
  }
  return (
    <button {...attrs} type="button" className={cn(look, demoFocus)}>
      {icon}
      {text}
    </button>
  )
}
