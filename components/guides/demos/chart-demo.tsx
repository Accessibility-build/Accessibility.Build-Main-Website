"use client"

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react"
import { GuideDemo, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-charts: one hand-drawn SVG line chart with
 * the summary, the focusable points and the data table the guide asks for,
 * against the hover-only chart most dashboards ship, in a sandboxed frame.
 * Every number, label and sentence comes from SERIES, so the chart, the
 * summary and the table cannot disagree.
 */

const MONTHS = ["January", "February", "March", "April", "May", "June"]
const SERIES = [
  { id: "chat", name: "Chat", values: [40, 72, 115, 138, 174, 210] },
  { id: "email", name: "Email", values: [150, 148, 146, 96, 88, 81] },
]
const TITLE = "Support tickets by month, 2026"
const LAST = MONTHS.length - 1
const [chat, email] = SERIES
const OVERTOOK = MONTHS[chat.values.findIndex((value, i) => value > email.values[i])]
const SUMMARY = `Chat overtook email in ${OVERTOOK}. Chat rose from ${chat.values[0]} tickets in January to ${chat.values[LAST]} in June, while email fell from ${email.values[0]} to ${email.values[LAST]}.`

const pointName = (s: number, m: number) => `${MONTHS[m]}, ${SERIES[s].name.toLowerCase()}: ${SERIES[s].values[m]} tickets`

// Plot geometry in CSS pixels. Only the width is fluid, so text never scales down.
const HEIGHT = 310
const TOP = 52
const BOTTOM = 280
const LEFT = 30
const RIGHT = 49
const TICKS = [0, 50, 100, 150, 200]
const yOf = (value: number) => BOTTOM - (value / 220) * (BOTTOM - TOP)

export function ChartDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Chart, Built Two Ways"
      intro={
        <>
          <p>
            Here is one small dataset drawn twice, in the same two colours. The
            first chart follows this guide: a written summary, points you can
            reach with the keyboard, and a{" "}
            <a href="#data-table" className={demoLink}>
              data table
            </a>{" "}
            made from the same numbers. The second keeps its values in a tooltip
            that appears on hover, which is how many dashboards ship.
          </p>
          <p>
            Give yourself one question to answer in each:{" "}
            <strong className="text-slate-900 dark:text-white">
              how many chat tickets came in during March?
            </strong>
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Show in greyscale</strong> and press <kbd>Space</kbd>.
          Can you still tell which line is chat?
        </>,
        <>
          Press <kbd>Tab</kbd> to move into the chart, then use the arrow keys to
          find the number for March.
        </>,
        <>
          Press <kbd>Escape</kbd> while a value is showing.
        </>,
        <>Point at a dot with a mouse, or tap one, then move onto the tooltip.</>,
        <>Look for the same numbers as text, without touching the chart.</>,
      ]}
      versions={[
        {
          id: "reachable",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>Inline SVG with a summary, focusable points and a table.</strong>{" "}
              The lines differ in dash and marker as well as colour, and each one
              carries its name. The table is one press away in a{" "}
              <code>&lt;details&gt;</code> element.
            </>
          ),
          stage: <ReachableChart />,
          keyboard: [
            <>
              The chart is one tab stop. <kbd>Left</kbd> and <kbd>Right</kbd> move
              by month, <kbd>Up</kbd> and <kbd>Down</kbd> move between the lines,
              and <kbd>Home</kbd> and <kbd>End</kbd> jump to January and June.
            </>,
            <>
              The value appears on focus as well as on hover, and stays while you
              point at it. <kbd>Escape</kbd> hides it and leaves focus where it
              was.
            </>,
            <>
              In greyscale, chat is still the solid line with round markers and
              email the dashed line with square ones.
            </>,
          ],
          screenReader: [
            <>
              The caption gives the finding before the picture: chat overtook
              email in {OVERTOOK}.
            </>,
            <>
              Each point is named with its month, series and value, so landing on
              one typically announces &ldquo;{pointName(0, 2)}&rdquo;. Nothing is
              sent to a live region, because you would hear it twice.
            </>,
            <>
              On Windows, a screen reader in browse mode typically keeps the arrow
              keys for itself and reads the points in order, chat first and then
              email. Every name makes sense on its own, so that works too.
            </>,
            <>
              The SVG is a named group here. The <code>role=&quot;img&quot;</code>{" "}
              that suits a static chart would hide its points.
            </>,
            <>
              In the table, row and column headers travel with each cell, so a
              number is never read on its own.
            </>,
          ],
        },
        {
          id: "hover-only",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>The same numbers, behind hover only.</strong>{" "}
              It runs in a sandboxed frame. With a mouse it feels finished, which
              makes it easy to approve.
            </>
          ),
          stage: <HoverOnlyChart />,
          keyboard: [
            <>
              <kbd>Tab</kbd> goes from <strong>Show in greyscale</strong> straight
              to <strong>Read the full report</strong>. Nothing in the chart takes
              focus, so no value can be read.
            </>,
            <>
              With a mouse, the tooltip disappears as you move towards it, and{" "}
              <kbd>Escape</kbd> does not close it. On a touch screen you have to
              land a finger on a dot 8 pixels wide.
            </>,
            <>
              In greyscale both lines turn the same grey, and so do the two
              legend keys that were meant to tell them apart.
            </>,
          ],
          screenReader: [
            <>
              The SVG has no role and no name. What is typically read is loose
              axis text: the numbers up the side, then six month names.
            </>,
            <>
              The dots are unnamed shapes, so none of the twelve values is in the
              accessibility tree until a mouse finds one.
            </>,
            <>There is no summary and no table, so there is nowhere else to look.</>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version. It checks an SVG for a name when it has{" "}
              <code>role=&quot;img&quot;</code>, and this one has no role at all.
              That is why{" "}
              <a href="#testing" className={demoLink}>
                the testing section
              </a>{" "}
              starts by covering up the picture.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: the focusable points from section 7, plus section 4's table. */
/* ------------------------------------------------------------------------ */

type Point = { s: number; m: number }

// Class names are written out in full so Tailwind can find them.
// SVG keeps its own colours in forced-colours mode, so the marks and axis text are pointed at the system ones.
const STYLES = [
  {
    stroke: "stroke-blue-700 dark:stroke-blue-400 forced-colors:!stroke-[CanvasText]",
    fill: "fill-blue-700 dark:fill-blue-400 forced-colors:!fill-[CanvasText]",
    dash: undefined,
  },
  {
    stroke: "stroke-green-800 dark:stroke-green-500 forced-colors:!stroke-[CanvasText]",
    fill: "fill-green-800 dark:fill-green-500 forced-colors:!fill-[CanvasText]",
    dash: "7 5",
  },
]

function ReachableChart() {
  const log = useDemoLog()
  const plotRef = useRef<HTMLDivElement>(null)
  const pointRefs = useRef(new Map<string, SVGGElement>())
  const hideTimer = useRef(0)
  const [width, setWidth] = useState(520)
  const [grey, setGrey] = useState(false)
  // Roving tabindex: the one point Tab lands on.
  const [current, setCurrent] = useState<Point>({ s: 0, m: 0 })
  const [tip, setTip] = useState<Point | null>(null)
  const titleId = useId()
  const hintId = useId()

  useEffect(() => {
    const plot = plotRef.current
    if (!plot) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(plot)
    return () => {
      observer.disconnect()
      window.clearTimeout(hideTimer.current)
    }
  }, [])

  // Escape has to work for a hovered tooltip too, when focus is elsewhere (1.4.13).
  // A press anywhere else closes it as well, because touch has no Escape key and
  // some touch browsers leave focus on the point when you tap outside it.
  useEffect(() => {
    if (!tip) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      setTip(null)
      const name = document.activeElement?.closest("[data-point]")?.getAttribute("aria-label")
      log(name ? `Escape hid the tooltip. Focus is still on “${name}”.` : "Escape hid the tooltip.")
    }
    const onPress = (event: globalThis.PointerEvent) => {
      if (!(event.target as Element).closest?.("[data-point], [data-tip]")) setTip(null)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPress)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPress)
    }
  }, [tip, log])

  const xOf = (m: number) => LEFT + 10 + (m * (width - LEFT - RIGHT - 10)) / LAST
  const hit = Math.min(30, (width - LEFT - RIGHT - 10) / LAST)

  const show = (point: Point) => {
    window.clearTimeout(hideTimer.current)
    setTip(point)
  }

  // A short delay lets the pointer cross onto the tooltip without losing it.
  const hideSoon = () => {
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      const focused = document.activeElement?.closest<SVGGElement>("[data-point]")
      setTip(focused ? { s: Number(focused.dataset.s), m: Number(focused.dataset.m) } : null)
    }, 250)
  }

  const onPointFocus = (event: FocusEvent<SVGGElement>, point: Point) => {
    setCurrent(point)
    show(point)
    log(`Focus moved to the point “${event.currentTarget.getAttribute("aria-label")}”, and its value appeared.`)
  }

  const onPointEnter = (event: PointerEvent<SVGGElement>, point: Point) => {
    if (event.pointerType !== "mouse") return
    show(point)
    log(`The mouse is over “${pointName(point.s, point.m)}”, and its value appeared.`)
  }

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const { s, m } = current
    // Up and Down follow the picture: to the line above or below in this month.
    const other = SERIES.findIndex((_, i) => i !== s)
    const otherIsAbove = SERIES[other].values[m] > SERIES[s].values[m]
    const moves: Record<string, Point> = {
      ArrowLeft: { s, m: Math.max(0, m - 1) },
      ArrowRight: { s, m: Math.min(LAST, m + 1) },
      ArrowUp: { s: otherIsAbove ? other : s, m },
      ArrowDown: { s: otherIsAbove ? s : other, m },
      Home: { s, m: 0 },
      End: { s, m: LAST },
    }
    const next = moves[event.key]
    if (!next || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    if (next.s === s && next.m === m) {
      log("There is no point further that way, so focus stayed put.")
      return
    }
    pointRefs.current.get(`${next.s}-${next.m}`)?.focus()
  }

  const tipY = tip ? yOf(SERIES[tip.s].values[tip.m]) : 0
  const tipAbove = tip ? SERIES.every((line) => line.values[tip.m] <= SERIES[tip.s].values[tip.m]) : true

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Support dashboard</p>
      <label className="mt-2 inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={grey}
          onChange={(event) => {
            setGrey(event.target.checked)
            log(
              event.target.checked
                ? "Greyscale on. Dashes, marker shapes and the names on the lines still separate the series."
                : "Greyscale off.",
            )
          }}
          className={cn("h-5 w-5 accent-blue-700 dark:accent-blue-400", demoFocus)}
        />
        Show in greyscale
      </label>

      <figure className={cn("mt-3", grey && "grayscale")}>
        <figcaption>
          <span id={titleId} className="block font-semibold">
            {TITLE}
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-slate-700 dark:text-slate-300">{SUMMARY}</span>
        </figcaption>

        <div ref={plotRef} className="relative mt-3" style={{ height: HEIGHT }}>
          <svg
            role="group"
            aria-label={`Line chart with ${SERIES.length * MONTHS.length} data points`}
            aria-describedby={hintId}
            width="100%"
            height={HEIGHT}
            className="block overflow-visible text-xs"
            onKeyDown={onKeyDown}
          >
            {/* Real text for anyone who can see it. Hidden from assistive technology because every point repeats it. */}
            <g aria-hidden="true" className="fill-slate-700 dark:fill-slate-300 forced-colors:!fill-[CanvasText]">
              <text x={0} y={16}>
                Tickets
              </text>
              {TICKS.map((tick) => (
                <g key={tick}>
                  <line
                    x1={LEFT}
                    x2={width - RIGHT + 12}
                    y1={yOf(tick)}
                    y2={yOf(tick)}
                    className={tick ? "stroke-slate-200 dark:stroke-slate-800" : "stroke-slate-500 dark:stroke-slate-400"}
                  />
                  <text x={LEFT - 8} y={yOf(tick) + 4} textAnchor="end">
                    {tick}
                  </text>
                </g>
              ))}
              {MONTHS.map((month, m) => (
                <text key={month} x={xOf(m)} y={BOTTOM + 20} textAnchor="middle" className="text-[11px] sm:text-xs">
                  {month.slice(0, 3)}
                </text>
              ))}
              {SERIES.map((line, s) => (
                <g key={line.id}>
                  <polyline
                    points={line.values.map((value, m) => `${xOf(m)},${yOf(value)}`).join(" ")}
                    fill="none"
                    strokeWidth={2.5}
                    strokeDasharray={STYLES[s].dash}
                    className={STYLES[s].stroke}
                  />
                  <text
                    x={xOf(LAST) + 11}
                    y={yOf(line.values[LAST]) + 5}
                    className={cn("text-sm font-semibold", STYLES[s].fill)}
                  >
                    {line.name}
                  </text>
                </g>
              ))}
            </g>

            {SERIES.map((line, s) =>
              line.values.map((value, m) => {
                const x = xOf(m)
                const y = yOf(value)
                return (
                  <g
                    key={`${line.id}-${m}`}
                    ref={(node) => {
                      if (node) pointRefs.current.set(`${s}-${m}`, node)
                      else pointRefs.current.delete(`${s}-${m}`)
                    }}
                    role="img"
                    aria-label={pointName(s, m)}
                    tabIndex={current.s === s && current.m === m ? 0 : -1}
                    data-point=""
                    data-s={s}
                    data-m={m}
                    onFocus={(event) => onPointFocus(event, { s, m })}
                    onBlur={hideSoon}
                    onPointerEnter={(event) => onPointEnter(event, { s, m })}
                    onPointerLeave={(event) => event.pointerType === "mouse" && hideSoon()}
                    // Not every touch browser focuses an SVG element on tap.
                    onClick={(event) => {
                      event.currentTarget.focus()
                      show({ s, m })
                    }}
                    className="group cursor-pointer focus-visible:outline-none"
                  >
                    <rect x={x - hit / 2} y={y - 15} width={hit} height={30} fill="transparent" />
                    <circle
                      cx={x}
                      cy={y}
                      r={11}
                      strokeWidth={3}
                      className="fill-white stroke-slate-900 opacity-0 group-focus-visible:opacity-100 dark:fill-slate-950 dark:stroke-white forced-colors:!fill-[Canvas] forced-colors:!stroke-[Highlight]"
                    />
                    {s === 0 ? (
                      <circle cx={x} cy={y} r={5.5} className={STYLES[s].fill} />
                    ) : (
                      <rect x={x - 5} y={y - 5} width={10} height={10} className={STYLES[s].fill} />
                    )}
                  </g>
                )
              }),
            )}
          </svg>

          {tip ? (
            // The point already carries this text as its name, so it is not repeated to assistive technology.
            <div
              aria-hidden="true"
              data-tip=""
              onPointerEnter={() => window.clearTimeout(hideTimer.current)}
              onPointerLeave={hideSoon}
              className={cn(
                "absolute z-10 w-28 -translate-x-1/2 rounded-md border border-transparent bg-slate-900 px-2 py-1.5 text-center text-xs text-white shadow-lg dark:bg-slate-100 dark:text-slate-900",
                tipAbove && "-translate-y-full",
              )}
              style={{
                left: Math.min(Math.max(xOf(tip.m), 56), width - 56),
                top: tipAbove ? tipY - 14 : tipY + 14,
              }}
            >
              <span className="block text-sm font-semibold">{SERIES[tip.s].values[tip.m]} tickets</span>
              {SERIES[tip.s].name}, {MONTHS[tip.m]}
            </div>
          ) : null}
        </div>

        <p id={hintId} className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Arrow keys move between points. Escape hides the value.
        </p>

        <details
          className="mt-3"
          onToggle={(event) =>
            log(
              event.currentTarget.open
                ? "The data table opened: the same twelve values, as text."
                : "The data table closed.",
            )
          }
        >
          <summary className={cn("w-fit cursor-pointer rounded py-2 text-sm", demoLink, demoFocus)}>
            Show data table
          </summary>
          <table className="mt-2 w-full max-w-sm text-left text-sm">
            <caption className="pb-2 text-left font-medium">{TITLE}</caption>
            <thead>
              <tr className="border-b border-slate-400 dark:border-slate-500">
                <th scope="col" className="py-1.5 pr-3 font-semibold">
                  Month
                </th>
                {SERIES.map((line) => (
                  <th key={line.id} scope="col" className="px-2 py-1.5 text-right font-semibold">
                    {line.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MONTHS.map((month, m) => (
                <tr key={month} className="border-b border-slate-200 dark:border-slate-800">
                  <th scope="row" className="py-1.5 pr-3 font-normal">
                    {month}
                  </th>
                  {SERIES.map((line) => (
                    <td key={line.id} className="px-2 py-1.5 text-right tabular-nums">
                      {line.values[m]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figure>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: values in a hover tooltip, series told apart by colour. */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Support dashboard</h3>
  <label class="check"><input type="checkbox" id="grey"> Show in greyscale</label>
  <div id="chart">
    <div class="title">${TITLE}</div>
    <div class="legend"><span><i class="chat"></i>Chat</span><span><i class="email"></i>Email</span></div>
    <div class="plot">
      <svg id="svg" width="100%" height="${HEIGHT}"></svg>
      <div class="tip" id="tip" hidden></div>
    </div>
  </div>
  <p><a href="#report">Read the full report</a></p>
</div>
`

// The same two colours as the accessible chart. They are close in lightness,
// so only hue separates them.
const BROKEN_CSS = `
:root { --chat: #1d4ed8; --email: #166534; }
:root.dark { --chat: #60a5fa; --email: #22c55e; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 32px; margin: 4px 0 12px; font-weight: 400; cursor: pointer; }
.check input { width: 20px; height: 20px; margin: 0; }
.grey { filter: grayscale(1); }
.title { font-weight: 600; }
.legend { display: flex; gap: 16px; margin-top: 4px; font-size: 14px; }
.legend span { display: inline-flex; align-items: center; gap: 6px; }
.legend i { width: 14px; height: 14px; border-radius: 3px; }
.chat { background: var(--chat); } .email { background: var(--email); }
.plot { position: relative; height: ${HEIGHT}px; }
svg { display: block; overflow: visible; } svg text { font-size: 12px; fill: var(--muted); }
.tip { position: absolute; transform: translate(-50%, -100%); margin-top: -18px; padding: 4px 8px; border-radius: 6px;
  font-size: 13px; white-space: nowrap; background: var(--text); color: var(--bg); pointer-events: none; }
p { margin: 8px 0 0; }
`

const BROKEN_SCRIPT = `
(function () {
  var MONTHS = ${JSON.stringify(MONTHS)};
  var SERIES = ${JSON.stringify(SERIES)};
  var svg = document.getElementById("svg");
  var tip = document.getElementById("tip");
  var grey = document.getElementById("grey");
  function y(value) { return ${BOTTOM} - value / 220 * ${BOTTOM - TOP}; }

  function draw() {
    var width = svg.getBoundingClientRect().width;
    var x = function (m) { return ${LEFT + 12} + m * (width - ${LEFT + 12} - 16) / ${LAST}; };
    var out = "";
    ${JSON.stringify(TICKS)}.forEach(function (t) {
      out += '<line x1="${LEFT}" x2="' + width + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="var(--line)"/>' +
        '<text x="${LEFT - 8}" y="' + (y(t) + 4) + '" text-anchor="end">' + t + "</text>";
    });
    MONTHS.forEach(function (name, m) {
      out += '<text x="' + x(m) + '" y="${BOTTOM + 20}" text-anchor="middle">' + name.slice(0, 3) + "</text>";
    });
    SERIES.forEach(function (line) {
      out += '<polyline fill="none" stroke-width="2.5" stroke="var(--' + line.id + ')" points="' +
        line.values.map(function (v, m) { return x(m) + "," + y(v); }).join(" ") + '"/>';
    });
    SERIES.forEach(function (line, s) {
      line.values.forEach(function (v, m) {
        out += '<circle class="dot" data-s="' + s + '" data-m="' + m + '" cx="' + x(m) + '" cy="' + y(v) +
          '" r="4" fill="var(--' + line.id + ')"/>';
      });
    });
    svg.innerHTML = out;
    svg.querySelectorAll(".dot").forEach(function (dot) {
      dot.addEventListener("mouseenter", function () {
        var line = SERIES[dot.dataset.s];
        var value = line.values[dot.dataset.m];
        tip.textContent = line.name + ": " + value;
        tip.style.left = Math.min(Math.max(x(Number(dot.dataset.m)), 44), width - 44) + "px";
        tip.style.top = y(value) + "px";
        tip.hidden = false;
        demoLog("Hover showed \\u201c" + tip.textContent + "\\u201d for " + MONTHS[dot.dataset.m] + ". This tooltip is the only place that number exists.");
      });
      dot.addEventListener("mouseleave", function () {
        tip.hidden = true;
        demoLog("The pointer left the dot and the value disappeared.");
      });
    });
  }
  draw();
  window.addEventListener("resize", draw);

  grey.addEventListener("change", function () {
    document.getElementById("chart").className = grey.checked ? "grey" : "";
    demoLog(grey.checked
      ? "Greyscale on. Both lines and both legend keys are now the same grey."
      : "Greyscale off.");
  });

  document.addEventListener("focusin", function (event) {
    demoLog("Focus moved to the " + demoDescribe(event.target) +
      (event.target === grey ? "." : ". It went past the chart without stopping on a single value."));
  });
  document.addEventListener("keydown", function (event) {
    if (event.key.indexOf("Arrow") === 0) {
      demoLog(event.key.replace("Arrow", "") + " arrow: the chart did not respond. Focus is on the " + demoDescribe(document.activeElement) + ".");
    } else if (event.key === "Escape" && !tip.hidden) {
      demoLog("Escape: the tooltip is still showing.");
    }
  });
})();
`

function HoverOnlyChart() {
  return (
    <BrokenExample
      title="Broken chart example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={460}
    />
  )
}
