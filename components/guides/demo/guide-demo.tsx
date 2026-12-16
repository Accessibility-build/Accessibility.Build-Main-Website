"use client"

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { CheckCircle2, Keyboard, ListOrdered, MousePointerClick, Volume2, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Live demo block for component-pattern guides: one pattern, built right and
 * built the common broken way, with a version switch, the steps to try, what a
 * keyboard and a screen reader user meet in each, and a log of what actually
 * happened (so a reader without a screen reader can still compare the two).
 *
 * The guide page stays a Server Component: it renders a small client component
 * per pattern (components/guides/demos/<pattern>-demo.tsx) that fills this in.
 * Accessible versions run on the page itself; broken versions run inside
 * IsolatedDemoFrame so their failures cannot leak into the guide.
 */

export interface DemoVersion {
  id: string
  kind: "accessible" | "broken"
  /** Short label for the version switch. */
  label: string
  /** One or two sentences shown above the stage: what this version is and where it runs. */
  summary: ReactNode
  /** The working example. */
  stage: ReactNode
  /** What a keyboard user meets, one item per line. */
  keyboard: ReactNode[]
  /** What a screen reader user hears, one item per line. */
  screenReader: ReactNode[]
  /** Anything else worth saying about this version, such as what an automated scan reports. */
  note?: ReactNode
}

interface GuideDemoProps {
  /** Heading id, so the section can be linked to. */
  id: string
  title: ReactNode
  intro: ReactNode
  /** The same steps work for both versions, which is what makes them comparable. */
  steps: ReactNode[]
  versions: DemoVersion[]
}

type LogEntry = { n: number; text: string }

const DemoLogContext = createContext<(text: string) => void>(() => {})

/** Adds a line to the demo's "What just happened" log. */
export function useDemoLog() {
  return useContext(DemoLogContext)
}

/** Role and accessible name of a focused element, close enough for a demo log. */
export function describeElement(el: Element | null): string {
  if (!el || el === document.body || el === document.documentElement) {
    return "nothing (the page itself)"
  }
  const labels = (el as HTMLInputElement).labels
  const raw =
    el.getAttribute("aria-label") ??
    (labels && labels.length ? labels[0].textContent : null) ??
    (el as HTMLElement).innerText ??
    el.textContent ??
    ""
  const name = raw.replace(/\s+/g, " ").trim()
  const tag = el.tagName
  const inputRoles: Record<string, string> = { checkbox: "checkbox", radio: "radio button", range: "slider" }
  const role =
    el.getAttribute("role") ??
    (tag === "A"
      ? "link"
      : tag === "INPUT"
        ? (inputRoles[(el as HTMLInputElement).type] ?? "text field")
        : tag === "TEXTAREA"
          ? "text field"
          : tag.toLowerCase())
  return name ? `“${name}” ${role}` : role
}

const MAX_LOG = 8

export function GuideDemo({ id, title, intro, steps, versions }: GuideDemoProps) {
  const [activeId, setActiveId] = useState(versions[0]?.id)
  const [entries, setEntries] = useState<LogEntry[]>([])
  const counter = useRef(0)
  const name = useId()
  const logHeadingId = useId()

  const log = useCallback((text: string) => {
    counter.current += 1
    const entry = { n: counter.current, text }
    setEntries((prev) => [...prev, entry].slice(-MAX_LOG))
  }, [])

  const choose = (next: string) => {
    setActiveId(next)
    counter.current = 0
    setEntries([])
  }

  const active = versions.find((v) => v.id === activeId) ?? versions[0]
  if (!active) return null
  const broken = active.kind === "broken"

  return (
    <div>
      <DemoHeading id={id} title={title} intro={intro} />

      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/60 sm:p-6">
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900 dark:text-white">Version to try</legend>
          <div className="mt-2 inline-flex flex-wrap gap-1 rounded-lg border border-slate-400 bg-white p-1 dark:border-slate-500 dark:bg-slate-950">
            {versions.map((v) => {
              const selected = v.id === active.id
              const Icon = v.kind === "accessible" ? CheckCircle2 : XCircle
              return (
                <label
                  key={v.id}
                  className={cn(
                    "relative inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                    "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600 dark:has-[:focus-visible]:outline-blue-400",
                    selected
                      ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                  )}
                >
                  <input
                    type="radio"
                    name={name}
                    value={v.id}
                    checked={selected}
                    onChange={() => choose(v.id)}
                    className="sr-only"
                  />
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {v.label}
                </label>
              )
            })}
          </div>
        </fieldset>

        <div
          className={cn(
            "mt-4 rounded-lg border-l-4 px-4 py-3 text-sm leading-relaxed",
            broken
              ? "border-red-600 bg-red-50 text-red-950 dark:border-red-400 dark:bg-red-950/40 dark:text-red-50"
              : "border-green-600 bg-green-50 text-green-950 dark:border-green-400 dark:bg-green-950/40 dark:text-green-50",
          )}
        >
          {active.summary}
        </div>

        <DemoLogContext.Provider value={log}>
          {/* Side by side only when both fit. Measured in rem, so larger text stacks them too. */}
          <div className="mt-4 flex flex-wrap gap-4">
            <div className="min-w-0 shrink grow-[999] basis-[28rem]">{active.stage}</div>
            <div
              aria-labelledby={logHeadingId}
              role="group"
              className="min-w-0 grow basis-[17rem] rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"
            >
              <h3
                id={logHeadingId}
                className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"
              >
                <ListOrdered className="h-4 w-4 shrink-0" aria-hidden="true" />
                What just happened
              </h3>
              {entries.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Nothing yet. Try the steps below and each one is recorded here.
                </p>
              ) : (
                <ol start={entries[0].n} className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-800 dark:text-slate-200">
                  {entries.map((e) => (
                    <li key={e.n}>{e.text}</li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </DemoLogContext.Provider>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Try this in {versions.length > 2 ? "every version" : "both versions"}
            </h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <TabKeyNote framed={broken} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              What you will notice: {active.label.toLowerCase()}
            </h3>
            <ExperienceList icon={Keyboard} label="With a keyboard" items={active.keyboard} />
            <ExperienceList icon={Volume2} label="With a screen reader" items={active.screenReader} />
          </div>
        </div>

        {active.note ? (
          <div className="mt-6 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
            {active.note}
          </div>
        ) : null}
      </div>
    </div>
  )
}

// Two browsers treat the Tab key differently enough to make a demo look wrong.
// Known only in the browser, so the server renders neither note.
type TabQuirk = "safari" | "firefox" | null
const subscribeToNothing = () => () => {}
function readTabQuirk(): TabQuirk {
  const ua = navigator.userAgent
  if (/Firefox\//.test(ua)) return "firefox"
  // iPadOS Safari also reports a Mac, but it has a touch screen.
  if (/Macintosh/.test(ua) && /Version\/.*Safari\//.test(ua) && navigator.maxTouchPoints === 0) return "safari"
  return null
}

function TabKeyNote({ framed }: { framed: boolean }) {
  const quirk = useSyncExternalStore(subscribeToNothing, readTabQuirk, () => null)
  // Firefox stops on a frame's own page before the first control inside it.
  if (!quirk || (quirk === "firefox" && !framed)) return null
  return (
    <p className="mt-4 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
      {quirk === "safari" ? (
        <>
          <strong>You are using Safari,</strong> where <kbd>Tab</kbd> skips links and buttons by default. For the
          steps to work, turn on <strong>Keyboard navigation</strong> in your Mac&apos;s Keyboard settings, and{" "}
          <strong>Press Tab to highlight each item on a webpage</strong> in Safari&apos;s Advanced settings.
        </>
      ) : (
        <>
          <strong>You are using Firefox,</strong> where the first <kbd>Tab</kbd> into this example lands on the frame
          itself and shows no outline. Press <kbd>Tab</kbd> once more to reach the first control.
        </>
      )}
    </p>
  )
}

function DemoHeading({ id, title, intro }: { id: string; title: ReactNode; intro: ReactNode }) {
  return (
    <>
      <h2
        id={id}
        className="mb-6 flex scroll-mt-24 items-center gap-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
      >
        <MousePointerClick className="h-7 w-7 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        {/* One flex item, so a title with inline code still reads as one line. */}
        <span className="min-w-0">{title}</span>
      </h2>
      <div className="mb-6 max-w-3xl space-y-4 leading-relaxed text-muted-foreground">{intro}</div>
    </>
  )
}

interface GuideLabProps {
  /** Heading id, so the section can be linked to. */
  id: string
  title: ReactNode
  intro: ReactNode
  /** The controls and the example they change. */
  children: ReactNode
  /** What to look for, one item per line. */
  notice?: ReactNode[]
  /** Anything else worth saying, such as what an automated scan can and cannot tell you here. */
  note?: ReactNode
}

/**
 * The same frame for topics where the reader changes something and sees the
 * result (colour, spacing, target size) rather than comparing a right and a
 * broken build.
 */
export function GuideLab({ id, title, intro, children, notice, note }: GuideLabProps) {
  return (
    <div>
      <DemoHeading id={id} title={title} intro={intro} />
      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/60 sm:p-6">
        {children}
        {notice?.length ? (
          <div className="mt-6">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">What to notice</h3>
            <ul className="mt-2 max-w-3xl list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {notice.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {note ? (
          <div className="mt-6 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
            {note}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function ExperienceList({
  icon: Icon,
  label,
  items,
}: {
  icon: typeof Keyboard
  label: string
  items: ReactNode[]
}) {
  return (
    <div className="mt-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {label}
      </p>
      <ul className="mt-1 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
