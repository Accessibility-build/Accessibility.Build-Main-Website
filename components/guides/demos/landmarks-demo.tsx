"use client"

import { useId, useState, type ReactNode } from "react"
import { AlertTriangle, ArrowRight, Heading, Map as MapIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/landmarks-page-structure: one miniature page whose
 * look never changes, and the two lists a screen reader user would get from
 * it, worked out again each time a markup decision changes.
 *
 * The example page is a picture plus a small element tree, never live markup.
 * Rendered for real, it would put a second main, banner and contentinfo into
 * this guide: the very mistake the guide warns about, and something screen
 * reader users would meet in their own landmarks list. A sandboxed frame would
 * not help, because assistive technology reads a frame's landmarks as part of
 * the page around it. So landmarkRole() applies the HTML mapping rules from
 * the guide's sections 1 to 4 to the tree, and the lists, the labels on the
 * picture and the markup shown are all read from that one tree.
 */
export function LandmarksDemo() {
  return (
    <GuideLab
      id="try-it"
      title="Try It: The Maps Behind the Page"
      intro={
        <p>
          Here is a small library page and the two lists a screen reader user can
          pull up from it. Change how the page is marked up and watch the lists.
          Apart from the small labels drawn on it, the page looks the same
          whatever you choose, which is the problem: you cannot see a missing
          landmark by looking.
        </p>
      }
      notice={[
        <>
          With <strong>All divs</strong>, the page looks finished and both lists
          are empty. The only way through it is from top to bottom.
        </>,
        <>
          Move the footer inside <code>&lt;main&gt;</code> and it disappears from
          the landmarks list, although the <code>&lt;footer&gt;</code> is still in
          the markup. That is the scoping rule in{" "}
          <a href="#scoping" className={demoLink}>
            section 2
          </a>
          .
        </>,
        <>
          Without names, the two navs give you &ldquo;navigation&rdquo; and
          &ldquo;navigation&rdquo;, and you have to visit each one to find out
          which is which.
        </>,
        <>
          Levels chosen for their size still make a headings list, but an
          untrue one: a level 4 with no level 2 or 3 above it sounds like
          something is missing.
        </>,
      ]}
      note={
        <>
          <strong>About this example:</strong> the library page is a picture with
          a description, not live markup, so it adds no landmarks or headings to
          this guide. The lists are worked out from the markup shown under it,
          using the rules browsers follow. To see the real thing, open your screen
          reader&apos;s landmarks list on this guide: you should find one main
          region and every nav with its own name.
        </>
      }
    >
      <StructureLab />
    </GuideLab>
  )
}

interface Choices {
  native: boolean
  navNames: boolean
  footerAtTop: boolean
  sectionName: boolean
  headings: "order" | "size" | "styled"
}

const presets: { label: string; choices: Choices }[] = [
  { label: "Built right", choices: { native: true, navNames: true, footerAtTop: true, sectionName: true, headings: "order" } },
  { label: "Common mistakes", choices: { native: true, navNames: false, footerAtTop: false, sectionName: false, headings: "size" } },
  { label: "All divs", choices: { native: false, navNames: false, footerAtTop: false, sectionName: false, headings: "styled" } },
]

const headingOptions: { value: Choices["headings"]; label: ReactNode }[] = [
  { value: "order", label: <><code>h1</code> to <code>h3</code>, in order</> },
  { value: "size", label: "Levels picked for their size" },
  { value: "styled", label: <>Styled <code>&lt;div&gt;</code>s, no headings</> },
]

interface El {
  /** Which part of the picture this element is. */
  part?: Part
  tag: string
  attrs: Record<string, string>
  children: (El | string)[]
}

type Part = "header" | "nav" | "main" | "section" | "aside" | "footer" | "footnav" | "title" | "hours" | "holidays" | "events"

const el = (tag: string, attrs: Record<string, string>, children: (El | string)[], part?: Part): El => ({ part, tag, attrs, children })

/** The example page as a tree, for the choices made. */
function build(c: Choices): El[] {
  const region = (tag: string, part: Part, children: (El | string)[], name?: Record<string, string>) =>
    c.native ? el(tag, name ?? {}, children, part) : el("div", { class: part }, children, part)

  const levels = { order: ["h1", "h2", "h3", "h2"], size: ["h1", "h4", "h6", "h3"], styled: ["div", "div", "div", "div"] }[c.headings]
  const heading = (i: number, part: Part, text: string, attrs: Record<string, string> = {}) =>
    el(levels[i], c.headings === "styled" ? { ...attrs, class: i ? "subtitle" : "title" } : attrs, [text], part)

  const named = c.native && c.sectionName
  const footer = region("footer", "footer", [
    region("nav", "footnav", ["Contact, Privacy"], c.navNames ? { "aria-label": "Footer" } : {}),
  ])

  return [
    region("header", "header", [
      "Fernhill Library",
      region("nav", "nav", ["Visit, Catalogue, Events"], c.navNames ? { "aria-label": "Primary" } : {}),
    ]),
    region("main", "main", [
      heading(0, "title", "Visit the library"),
      region(
        "section",
        "section",
        [
          heading(1, "hours", "Opening hours", named ? { id: "hours" } : {}),
          heading(2, "holidays", "Public holidays"),
        ],
        named ? { "aria-labelledby": "hours" } : {},
      ),
      ...(c.native && !c.footerAtTop ? [footer] : []),
    ]),
    region("aside", "aside", [heading(3, "events", "Events this week")]),
    ...(c.native && !c.footerAtTop ? [] : [footer]),
  ]
}

const flatten = (nodes: (El | string)[]): El[] =>
  nodes.flatMap((n) => (typeof n === "string" ? [] : [n, ...flatten(n.children)]))

/** The landmark role an element exposes, or null: the rules in sections 1 to 4 of the guide. */
function landmarkRole(node: El, ancestors: El[]): string | null {
  const nested = ancestors.some((a) => ["article", "aside", "main", "nav", "section"].includes(a.tag))
  switch (node.tag) {
    case "main":
      return "main"
    case "nav":
      return "navigation"
    case "aside":
      return "complementary"
    case "header":
      return nested ? null : "banner"
    case "footer":
      return nested ? null : "contentinfo"
    case "section":
      return node.attrs["aria-label"] || node.attrs["aria-labelledby"] ? "region" : null
    default:
      return null
  }
}

interface Entry {
  part: Part
  text: string
  level?: number
}

function landmarksOf(page: El[]): Entry[] {
  const all = flatten(page)
  const nameOf = (node: El) =>
    node.attrs["aria-label"] ?? all.find((n) => n.attrs.id && n.attrs.id === node.attrs["aria-labelledby"])?.children.join("") ?? ""
  const walk = (nodes: (El | string)[], ancestors: El[]): Entry[] =>
    nodes.flatMap((n) => {
      if (typeof n === "string") return []
      const role = landmarkRole(n, ancestors)
      const own = role && n.part ? [{ part: n.part, text: `${nameOf(n)} ${role}`.trim() }] : []
      return [...own, ...walk(n.children, [...ancestors, n])]
    })
  return walk(page, [])
}

const headingsOf = (page: El[]): Entry[] =>
  flatten(page).flatMap((n) =>
    n.part && /^h[1-6]$/.test(n.tag) ? [{ part: n.part, text: n.children.join(""), level: Number(n.tag[1]) }] : [],
  )

function toHtml(nodes: (El | string)[], depth = 0): string {
  const pad = "  ".repeat(depth)
  return nodes
    .map((n) => {
      if (typeof n === "string") return pad + n
      const open = `<${n.tag}${Object.entries(n.attrs).map(([k, v]) => ` ${k}="${v}"`).join("")}>`
      return n.children.some((c) => typeof c !== "string")
        ? `${pad}${open}\n${toHtml(n.children, depth + 1)}\n${pad}</${n.tag}>`
        : `${pad}${open}${n.children.join("")}</${n.tag}>`
    })
    .join("\n")
}

const plural = (n: number, word: string) => `${n || "No"} ${word}${n === 1 ? "" : "s"}`
const panel = "rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"
const box = cn("h-4 w-4 shrink-0 accent-blue-700 disabled:cursor-not-allowed dark:accent-blue-400", demoFocus)

function StructureLab() {
  const [choices, setChoices] = useState(presets[0].choices)
  const [cursor, setCursor] = useState<{ kind: "landmark" | "heading"; index: number } | null>(null)
  const [jumped, setJumped] = useState("")
  const id = useId()

  const page = build(choices)
  const lists = { landmark: landmarksOf(page), heading: headingsOf(page) }
  const at = cursor ? lists[cursor.kind][cursor.index]?.part : undefined

  const change = (next: Partial<Choices>) => {
    setChoices((prev) => ({ ...prev, ...next }))
    setCursor(null)
    setJumped("")
  }

  // The same as pressing D or H in NVDA: move to the next one, or be told there is none.
  const jump = (kind: "landmark" | "heading") => {
    const index = cursor?.kind === kind ? cursor.index + 1 : 0
    const entry = lists[kind][index]
    if (!entry) {
      setJumped(`No next ${kind}`)
      return
    }
    setCursor({ kind, index })
    setJumped(kind === "landmark" ? `${entry.text} landmark` : `${entry.text}, heading level ${entry.level}`)
  }

  const regionOptions: { key: "native" | "navNames" | "footerAtTop" | "sectionName"; label: ReactNode }[] = [
    { key: "native", label: <><code>header</code>, <code>nav</code>, <code>main</code>, <code>section</code>, <code>aside</code> and <code>footer</code> instead of <code>div</code></> },
    { key: "navNames", label: <>A name on each <code>nav</code></> },
    { key: "footerAtTop", label: <><code>footer</code> kept outside <code>main</code></> },
    { key: "sectionName", label: <>A name on the opening hours <code>section</code></> },
  ]

  return (
    <div>
      <div className={panel}>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <Button key={p.label} type="button" variant="outline" size="sm" onClick={() => change(p.choices)}>
              {p.label}
            </Button>
          ))}
        </div>
        <div className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <fieldset>
            <legend className="pb-1 text-sm font-semibold">Regions</legend>
            {regionOptions.map((o) => {
              // Names and nesting mean nothing until the elements are real.
              const off = o.key !== "native" && !choices.native
              return (
                <label
                  key={o.key}
                  className={cn("flex min-h-10 items-center gap-2 text-sm", off ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer")}
                >
                  <input
                    type="checkbox"
                    checked={!off && choices[o.key]}
                    disabled={off}
                    onChange={(e) => change({ [o.key]: e.target.checked })}
                    className={box}
                  />
                  <span className="min-w-0">{o.label}</span>
                </label>
              )
            })}
          </fieldset>
          <fieldset>
            <legend className="pb-1 text-sm font-semibold">Headings</legend>
            {headingOptions.map((o) => (
              <label key={o.value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`${id}-headings`}
                  value={o.value}
                  checked={choices.headings === o.value}
                  onChange={() => change({ headings: o.value })}
                  className={box}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] xl:grid-cols-2">
        <div className={panel}>
          <h3 className="text-sm font-semibold">The page, with labels drawn on</h3>
          <Picture page={page} at={at} />
        </div>

        <div className={panel}>
          <EntryList icon={MapIcon} title="Landmarks list" empty="No landmarks. There is nothing to jump to." entries={lists.landmark} at={at} className="min-h-[13.5rem]" />
          <EntryList icon={Heading} title="Headings list" empty="No headings. The page has no outline." entries={lists.heading} at={at} className="mt-4 min-h-[9.5rem] border-t border-slate-300 pt-4 dark:border-slate-700" />
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-300 pt-4 dark:border-slate-700">
            <Button type="button" variant="outline" size="sm" onClick={() => jump("landmark")}>
              Next landmark
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => jump("heading")}>
              Next heading
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
          <p role="status" className="mt-2 min-h-10 text-sm">
            {jumped ? (
              <>
                Typically announced: <strong>&ldquo;{jumped}&rdquo;</strong>
              </>
            ) : (
              `${plural(lists.landmark.length, "landmark")}, ${plural(lists.heading.length, "heading").toLowerCase()} to jump to.`
            )}
          </p>
        </div>
      </div>

      <details className="mt-4 rounded-lg border border-slate-700 bg-slate-950 text-slate-100">
        <summary className="cursor-pointer rounded-lg px-4 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400">
          The markup these lists are read from
        </summary>
        {/* Wraps instead of scrolling, so it needs no Tab stop of its own. */}
        <pre className="whitespace-pre-wrap break-words px-4 pb-4 text-sm">
          <code>{toHtml(page)}</code>
        </pre>
      </details>
    </div>
  )
}

function EntryList({
  icon: Icon,
  title,
  empty,
  entries,
  at,
  className,
}: {
  icon: typeof MapIcon
  title: string
  empty: string
  entries: Entry[]
  at?: Part
  className: string
}) {
  return (
    <div className={className}>
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {title} ({entries.length})
      </h3>
      {entries.length ? (
        <ul className="mt-2 space-y-0.5 text-sm">
          {entries.map((entry, i) => {
            const level = entry.level ?? 1
            const previous = entries[i - 1]?.level ?? 0
            const same = !entry.level && entries.filter((e) => e.text === entry.text).length > 1
            const problem = entry.level && level > previous + 1 ? `skips from ${previous} to ${level}` : same ? "which one?" : null
            return (
              <li
                key={entry.part}
                style={entry.level ? { marginLeft: `${(level - 1) * 0.75}rem` } : undefined}
                className={cn(
                  "flex flex-wrap items-center gap-x-2 border-l-4 px-2 py-0.5",
                  at === entry.part ? "border-blue-700 bg-blue-50 font-semibold dark:border-blue-400 dark:bg-blue-950/60" : "border-transparent",
                )}
              >
                <span>
                  {entry.level ? <span className="text-muted-foreground">Level {level}: </span> : null}
                  {entry.text}
                </span>
                {problem ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-red-800 dark:text-red-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {problem}
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}

/** The page as everyone sees it. The boxes stay put; only their labels follow the markup. */
function Picture({ page, at }: { page: El[]; at?: Part }) {
  const nodes = new Map(flatten(page).map((n) => [n.part, n]))
  const landmarks = new Map(landmarksOf(page).map((e) => [e.part, e.text]))

  const region = (part: Part, className: string, children: ReactNode) => {
    const role = landmarks.get(part)
    return (
      <div
        className={cn(
          "rounded border p-2",
          role ? "border-solid border-blue-700 dark:border-blue-400" : "border-dashed border-slate-500 dark:border-slate-400",
          at === part && "ring-4 ring-blue-700 dark:ring-blue-400",
          className,
        )}
      >
        <span
          className={cn(
            "mb-1 inline-block rounded px-1 text-[0.6875rem] leading-4",
            role ? "bg-blue-700 text-white dark:bg-blue-300 dark:text-slate-950" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          )}
        >
          {role ?? `${nodes.get(part)?.tag}, no landmark`}
        </span>
        {children}
      </div>
    )
  }
  const heading = (part: Part, className: string) => (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 rounded font-semibold leading-snug", className, at === part && "ring-4 ring-blue-700 dark:ring-blue-400")}>
      {nodes.get(part)?.children.join("")}
      <span className="text-[0.6875rem] font-normal text-muted-foreground">{nodes.get(part)?.tag}</span>
    </p>
  )
  const line = (width: string) => <span className={cn("mt-1.5 block h-1.5 rounded bg-slate-200 dark:bg-slate-700", width)} />

  return (
    <div
      role="img"
      aria-label="The example page: a header with the name Fernhill Library and a menu, a main column titled Visit the library with opening hours, an events sidebar beside it, and a footer with two links. The lists that follow describe its structure."
      className="mt-3 space-y-2 rounded-md border border-slate-300 bg-slate-50 p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
    >
      {region(
        "header",
        "",
        <div className="flex flex-wrap items-end justify-between gap-2">
          <span className="font-bold">Fernhill Library</span>
          {region("nav", "", <span className="block text-xs">Visit · Catalogue · Events</span>)}
        </div>,
      )}
      <div className="grid gap-2 min-[420px]:grid-cols-[minmax(0,5fr)_minmax(6.75rem,3fr)]">
        {region(
          "main",
          "",
          <>
            {heading("title", "text-lg")}
            {line("w-full")}
            {region(
              "section",
              "mt-2",
              <>
                {heading("hours", "text-sm")}
                {line("w-4/5")}
                {heading("holidays", "mt-2 text-xs")}
                {line("w-3/5")}
              </>,
            )}
          </>,
        )}
        {region(
          "aside",
          "",
          <>
            {heading("events", "text-sm")}
            {line("w-full")}
            {line("w-4/5")}
            {line("w-full")}
          </>,
        )}
      </div>
      {region("footer", "", region("footnav", "w-fit", <span className="block text-xs">Contact · Privacy</span>))}
    </div>
  )
}
