"use client"

import { createElement, useId, useState, type MouseEvent, type ReactNode } from "react"
import { CheckCircle2, EarOff, Volume2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-breadcrumbs: change four markup decisions
 * and the trail looks the same every time, while what a screen reader typically
 * says changes completely.
 *
 * The choices build one small element tree. The live trail, the markup shown
 * and the spoken lines are all read from that tree, so they cannot disagree.
 */
export function BreadcrumbsDemo() {
  return (
    <GuideLab
      id="try-it"
      title="Try It: One Trail, Many Ways to Hear It"
      intro={
        <p>
          The breadcrumb below starts as a version you will have seen on plenty of
          sites: plain elements, slashes typed between the links, and bold text
          for the current page. Change one decision at a time. The trail will hardly move on
          screen, but the list of what a screen reader typically says will.
        </p>
      }
      notice={[
        <>
          The trail looks finished from the start. Nothing you can see tells you
          that it reads badly.
        </>,
        <>
          Slashes typed as text are read between every crumb, and as list items
          they are counted too: seven items for a four-step trail. A slash in the
          CSS <code>content</code> property is read the same way, which is why the
          CSS option draws a border instead.
        </>,
        <>
          A bare <code>&lt;nav&gt;</code> is in the landmarks list, but only as
          &ldquo;navigation&rdquo;, the same as a site menu with no name.
        </>,
        <>
          Only <code>aria-current=&quot;page&quot;</code> says where the trail
          ends. Bold text says nothing.
        </>,
      ]}
      note={
        <>
          <strong>About this example:</strong> the trail is live, so you can check
          it with your own screen reader. Its links go nowhere. When it is a named
          landmark it is called &ldquo;Example breadcrumb&rdquo; on this page,
          because the guide already has a real &ldquo;Breadcrumb&rdquo; at the top
          and{" "}
          <a href="/guides/landmarks-page-structure" className={demoLink}>
            two landmarks should not share a name
          </a>
          . Wording and order vary between screen readers, and whether a slash is
          spoken depends on the punctuation setting.
        </>
      }
    >
      <BreadcrumbLab />
    </GuideLab>
  )
}

interface Choices {
  separator: "text" | "hidden" | "css"
  wrapper: "div" | "nav" | "named"
  crumbs: "divs" | "list"
  current: "bold" | "aria"
}

const commonVersion: Choices = { separator: "text", wrapper: "div", crumbs: "divs", current: "bold" }
const rightVersion: Choices = { separator: "css", wrapper: "named", crumbs: "list", current: "aria" }

const questions: { [K in keyof Choices]: { key: K; legend: string; options: { value: Choices[K]; label: ReactNode }[] } } = {
  separator: {
    key: "separator",
    legend: "Separators",
    options: [
      { value: "text", label: "Typed as text" },
      { value: "hidden", label: <code>aria-hidden=&quot;true&quot;</code> },
      { value: "css", label: "Drawn as a CSS border" },
    ],
  },
  wrapper: {
    key: "wrapper",
    legend: "Wrapper",
    options: [
      { value: "div", label: <code>&lt;div&gt;</code> },
      { value: "nav", label: <><code>&lt;nav&gt;</code> with no name</> },
      { value: "named", label: <><code>&lt;nav&gt;</code> with a name</> },
    ],
  },
  crumbs: {
    key: "crumbs",
    legend: "Crumbs",
    options: [
      { value: "divs", label: <>Loose <code>&lt;div&gt;</code>s</> },
      { value: "list", label: <>An ordered list, <code>&lt;ol&gt;</code></> },
    ],
  },
  current: {
    key: "current",
    legend: "Current page",
    options: [
      { value: "bold", label: "Bold text only" },
      { value: "aria", label: <code>aria-current=&quot;page&quot;</code> },
    ],
  },
}

const trail = [
  { name: "Home", href: "/" },
  { name: "Shoes", href: "/shoes/" },
  { name: "Running", href: "/shoes/running/" },
  { name: "Trailblazer 3", href: null },
]

interface El {
  tag: "nav" | "div" | "ol" | "li" | "a" | "span"
  attrs: Record<string, string>
  children: (El | string)[]
}

/** The one tree everything else is read from. */
function build(c: Choices): El {
  const item = c.crumbs === "list" ? "li" : "div"
  const items: El[] = []
  trail.forEach((crumb, i) => {
    if (i > 0 && c.separator !== "css") {
      const attrs: Record<string, string> = c.separator === "hidden" ? { "aria-hidden": "true" } : {}
      items.push({ tag: item, attrs, children: ["/"] })
    }
    const content: El = crumb.href
      ? { tag: "a", attrs: { href: crumb.href }, children: [crumb.name] }
      : {
          tag: "span",
          attrs: c.current === "aria" ? { "aria-current": "page" } : { class: "bold" },
          children: [crumb.name],
        }
    items.push({ tag: item, attrs: {}, children: [content] })
  })
  return {
    tag: c.wrapper === "div" ? "div" : "nav",
    attrs: c.wrapper === "named" ? { "aria-label": "Breadcrumb" } : {},
    children: [{ tag: c.crumbs === "list" ? "ol" : "div", attrs: { class: "trail" }, children: items }],
  }
}

interface Line {
  text: string
  kind: "structure" | "crumb" | "noise" | "current"
}

/** What a screen reader typically says for the tree, in document order. */
function speak(el: El): Line[] {
  if (el.attrs["aria-hidden"] === "true") return []
  const inner = el.children.flatMap((child): Line[] =>
    typeof child === "string" ? [child === "/" ? { text: "slash", kind: "noise" } : { text: child, kind: "crumb" }] : speak(child),
  )
  if (el.tag === "nav") {
    const name = el.attrs["aria-label"]
    return [{ text: name ? `${name} navigation` : "navigation", kind: "structure" }, ...inner]
  }
  if (el.tag === "ol") {
    const count = el.children.filter((c) => typeof c !== "string" && c.attrs["aria-hidden"] !== "true").length
    return [{ text: `list, ${count} items`, kind: "structure" }, ...inner]
  }
  if (el.tag === "a") return [{ text: `${inner[0].text}, link`, kind: "crumb" }]
  if (el.attrs["aria-current"]) return [{ text: `${inner[0].text}, current page`, kind: "current" }]
  return inner
}

function toHtml(el: El, depth = 0): string {
  const pad = "  ".repeat(depth)
  const attrs = Object.entries(el.attrs).map(([name, value]) => ` ${name}="${value}"`).join("")
  // Items sit on one line; the wrapper and the trail open and close on their own.
  const oneLine = depth >= 2
  const inner = el.children.map((c) => (typeof c === "string" ? c : toHtml(c, depth + 1)))
  return oneLine
    ? `${pad}<${el.tag}${attrs}>${inner.map((s) => s.trim()).join("")}</${el.tag}>`
    : `${pad}<${el.tag}${attrs}>\n${inner.join("\n")}\n${pad}</${el.tag}>`
}

const CSS_SEPARATOR = `

/* An empty box, tilted into a slash: there is no text to read. */
.trail > * + *::before {
  content: "";
  height: 0.9em;
  border-right: 2px solid;
  transform: rotate(15deg);
}`

const stay = (event: MouseEvent) => event.preventDefault()

/** The same tree as real elements, with the page's own styles and landmark name. */
function live(el: El, cssSeparators: boolean, key?: number): ReactNode {
  const { class: className, href, "aria-label": label, ...attrs } = el.attrs
  return createElement(
    el.tag,
    {
      key,
      ...attrs,
      ...(label ? { "aria-label": "Example breadcrumb" } : {}),
      // Real links, so they can be tabbed to, but they must not leave the guide.
      ...(href ? { href: "#try-it", onClick: stay } : {}),
      className: cn(
        className === "trail" && "flex flex-wrap items-center gap-x-2.5 gap-y-1",
        (el.tag === "li" || el.tag === "div") && className !== "trail" && "flex items-center text-slate-600 dark:text-slate-400",
        (el.tag === "li" || (el.tag === "div" && !className)) &&
          cssSeparators &&
          "[&:not(:first-child)]:before:mr-2.5 [&:not(:first-child)]:before:h-[0.9em] [&:not(:first-child)]:before:rotate-[15deg] [&:not(:first-child)]:before:border-r-[1.5px] [&:not(:first-child)]:before:border-current [&:not(:first-child)]:before:content-['']",
        href && cn(demoLink, demoFocus, "inline-flex min-h-6 items-center rounded-sm"),
        el.tag === "span" && "font-bold text-slate-900 dark:text-white",
      ),
    },
    ...el.children.map((child, i) => (typeof child === "string" ? child : live(child, cssSeparators, i))),
  )
}

function BreadcrumbLab() {
  const [choices, setChoices] = useState<Choices>(commonVersion)
  const name = useId()
  const spokenId = useId()

  const tree = build(choices)
  const lines = speak(tree)
  const slashes = lines.filter((l) => l.kind === "noise").length
  const missing = [
    !lines.some((l) => l.text.endsWith("navigation")) && "That this is navigation. It is not in the landmarks list.",
    choices.wrapper === "nav" && "Which navigation this is.",
    !lines.some((l) => l.text.startsWith("list")) && "How many steps the trail has.",
    !lines.some((l) => l.kind === "current") && "Which page you are on.",
  ].filter((m): m is string => Boolean(m))

  return (
    <div>
      <ExamplePage label="Example product page">
        <div className="mt-3 min-h-14 text-sm sm:min-h-6">{live(tree, choices.separator === "css")}</div>
        <p className="mt-4 text-lg font-semibold">Trailblazer 3 running shoe</p>
        <p className="text-sm text-muted-foreground">Grippy sole, wide fit, in three colors.</p>
      </ExamplePage>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setChoices(commonVersion)}>
              Common version
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setChoices(rightVersion)}>
              Built right
            </Button>
          </div>
          <div className="mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-[max-content_max-content]">
            {Object.values(questions).map((q) => (
              <fieldset key={q.key}>
                <legend className="text-sm font-semibold">{q.legend}</legend>
                {q.options.map((option) => (
                  <label key={option.value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={`${name}-${q.key}`}
                      value={option.value}
                      checked={choices[q.key] === option.value}
                      onChange={() => setChoices((prev) => ({ ...prev, [q.key]: option.value }))}
                      className={cn("h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-400", demoFocus)}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
          <h3 id={spokenId} className="flex items-center gap-2 text-sm font-semibold">
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            What a screen reader typically says
          </h3>
          {/* Short on purpose: announcing the whole list on every change would be noise of its own. */}
          <p role="status" className="mt-1 text-sm text-muted-foreground">
            {lines.length} announcements, {slashes ? `${slashes} of them slashes` : "no slashes"}.
          </p>
          {/* Tall enough for the longest version, so the markup below does not jump. */}
          <div className="min-h-[21.5rem]">
            <ol aria-labelledby={spokenId} className="mt-3 space-y-1 text-sm">
              {lines.map((line, i) => (
                <li
                  key={i}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded border-l-4 px-3 py-0.5",
                    line.kind === "noise" && "border-red-600 bg-red-50 text-red-950 dark:border-red-400 dark:bg-red-950/40 dark:text-red-50",
                    line.kind === "current" && "border-green-600 bg-green-50 text-green-950 dark:border-green-400 dark:bg-green-950/40 dark:text-green-50",
                    line.kind === "structure" && "border-blue-600 bg-blue-50 text-blue-950 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-50",
                    line.kind === "crumb" && "border-slate-400 dark:border-slate-500",
                  )}
                >
                  <span>&ldquo;{line.text}&rdquo;</span>
                  {line.kind === "noise" ? (
                    <span className="flex items-center gap-1 text-xs">
                      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      noise
                    </span>
                  ) : line.kind === "current" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : null}
                </li>
              ))}
            </ol>
            {missing.length ? (
              <div className="mt-3 text-sm">
                <p className="flex items-center gap-2 font-semibold">
                  <EarOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  What it never says
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-10">
                  {missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-slate-700 bg-slate-950 p-4 text-slate-100">
        <h3 className="text-sm font-semibold">The markup behind it</h3>
        {/* Wraps instead of scrolling, so it needs no Tab stop of its own. */}
        <pre className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed sm:text-sm">
          <code>{toHtml(tree) + (choices.separator === "css" ? CSS_SEPARATOR : "")}</code>
        </pre>
      </div>
    </div>
  )
}
