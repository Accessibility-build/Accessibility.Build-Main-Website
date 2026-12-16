"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, MapPin, Minus, Plus, X } from "lucide-react"
import { GuideDemo, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-maps: the map-plus-list locator from section
 * 2, with the pan and zoom buttons from section 4 and the button markers from
 * section 5, against a drag-only map with div pins in a sandboxed frame.
 * The town is invented and drawn here as SVG: no tiles, no network requests.
 */

interface Store {
  id: string
  name: string
  address: string
  distance: string
  hours: string
  open: boolean
  /** Position in map units from the middle of town. */
  x: number
  y: number
}

const STORES: Store[] = [
  { id: "central", name: "Central", address: "5th and Main", distance: "0.4 miles", hours: "Open until 8pm", open: true, x: -20, y: 20 },
  { id: "riverside", name: "Riverside", address: "18 Canal Street", distance: "1.1 miles", hours: "Open until 6pm", open: true, x: 98, y: 82 },
  { id: "orchard", name: "Orchard Park", address: "2 Orchard Lane", distance: "1.6 miles", hours: "Closed, opens 9am", open: false, x: -122, y: -42 },
  { id: "eastgate", name: "Eastgate", address: "7 Station Road", distance: "2.3 miles", hours: "Open until 10pm", open: true, x: 130, y: -50 },
]

const fullName = (store: Store) => `Acme Coffee, ${store.name}`

// Both maps draw this same town. Colors come from CSS variables, and the
// labels divide by --map-scale so they stay 12px at every zoom level.
const MAP_ART = `
<rect x="-900" y="-900" width="1800" height="1800" fill="var(--land)"/>
<path d="M-200 -150h130v84l-130 40z" fill="var(--park)"/>
<path d="M30 -900C30 -300 90 -120 60 -20S40 120 70 220S90 600 90 900" fill="none" stroke="var(--water)" stroke-width="26"/>
<g fill="none" stroke="var(--road-edge)" stroke-width="13"><path d="M-900 20H900"/><path d="M-20 -900V900"/><path d="M-900 120L-200 -18L-20 -54"/><path d="M130 -900V900"/><path d="M130 -50L98 20L90 90L112 220L120 900"/></g>
<g fill="none" stroke="var(--road)" stroke-width="10"><path d="M-900 120L-200 -18L-20 -54"/><path d="M130 -50L98 20L90 90L112 220L120 900"/><path d="M130 -900V900"/><path d="M-20 -900V900"/><path d="M-900 20H900"/></g>
<g fill="var(--label)" stroke="var(--halo)" stroke-width="3" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" style="font-size:calc(12px / var(--map-scale));stroke-width:calc(3px / var(--map-scale))">
<text x="-98" y="24">Main Street</text><text x="-20" y="118">5th Avenue</text><text x="-112" y="-112">Orchard Park</text><text x="-76" y="-20">Orchard Lane</text><text x="54" y="-70">River Fern</text><text x="112" y="-124">Station Road</text><text x="104" y="136">Canal Street</text></g>
`

const MAP_COLORS =
  "[--halo:#ffffff] [--label:#334155] [--land:#e8edf3] [--park:#bbdfc2] [--road-edge:#94a3b8] [--road:#ffffff] [--water:#a5cdf0] dark:[--halo:#0f172a] dark:[--label:#e2e8f0] dark:[--land:#1e293b] dark:[--park:#1c4532] dark:[--road-edge:#64748b] dark:[--road:#334155] dark:[--water:#1e4a78]"

export function MapDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Store Locator, Built Two Ways"
      intro={
        <>
          <p>
            Both versions show the same four coffee shops on the same invented
            town. The first is the{" "}
            <a href="#the-map-list-pattern" className={demoLink}>
              map-plus-list pattern
            </a>{" "}
            from section 2: a list that answers every question, with a map wired
            to it. The second is the map on its own, moved by dragging, with pins
            that only a pointer can reach.
          </p>
          <p>
            Your task in each is the one a customer would have:{" "}
            <strong className="text-slate-900 dark:text-white">
              find out when the Riverside store closes.
            </strong>
          </p>
        </>
      }
      steps={[
        <>Using only the keyboard, find out when the Riverside store closes.</>,
        <>
          Move the map and zoom in without dragging, double-clicking or
          pinching.
        </>,
        <>Open a store from its pin, and note where focus goes.</>,
        <>
          Press <kbd>Escape</kbd> to close it again.
        </>,
        <>
          Now drag the map with a mouse, or sideways with a finger. That part works
          in both.
        </>,
      ]}
      versions={[
        {
          id: "map-list",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>A list of stores, with the map as a second view of it.</strong>{" "}
              Choosing <strong>Show on map</strong> moves the map and marks the
              same store in both places. Every drag has a button that does the
              same job.
            </>
          ),
          stage: <MapListStage />,
          keyboard: [
            <>
              You never need the map. Address, distance and opening hours are in
              the list as text.
            </>,
            <>
              The zoom and pan buttons move the map with one press, click or tap.
              With focus on the map itself, the arrow keys and{" "}
              <kbd>+</kbd> and <kbd>-</kbd> work as well.
            </>,
            <>
              Each pin is a button. Opening one moves focus into the details, and{" "}
              <kbd>Escape</kbd> closes them and puts focus back on the pin.
            </>,
            <>If a pin is out of view when focus reaches it, the map moves to show it.</>,
          ],
          screenReader: [
            <>
              Pins are announced by place: &ldquo;1. Acme Coffee, Central, 5th and
              Main. Open until 8pm. Show details.&rdquo;
            </>,
            <>
              After each move, a status message names the stores now in view, so
              panning is not a guess.
            </>,
            <>
              The store you chose is marked with <code>aria-current</code> in the
              list and on the map.
            </>,
            <>
              The map is a named group, not{" "}
              <code>role=&quot;application&quot;</code>, so normal reading
              commands keep working. On Windows that typically means the arrow keys
              stay with the screen reader in browse mode, and the buttons move the
              map instead. The drawing itself is hidden.
            </>,
          ],
        },
        {
          id: "drag-only",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>The map is the whole locator.</strong>{" "}
              It runs in a sandboxed frame. Drag to move it, double-click to zoom
              and click a pin for details. There is no other way in.
            </>
          ),
          stage: <DragOnlyStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> goes from <strong>Order online</strong> to{" "}
              <strong>Contact us</strong>. The map and its pins are{" "}
              <code>&lt;div&gt;</code> elements, so focus passes them by and the
              opening hours stay out of reach.
            </>,
            <>
              There are no buttons for moving or zooming. Anyone who cannot hold
              and drag a pointer sees only the part of town that loaded.
            </>,
            <>
              If you do open a pin with a mouse, focus does not follow and{" "}
              <kbd>Escape</kbd> does nothing.
            </>,
            <>
              A green pin means open and a red pin means closed, and nothing on
              the page says so.
            </>,
          ],
          screenReader: [
            <>
              What is typically read is loose street names from the drawing.
              Nothing says that this is a map or how many stores there are.
            </>,
            <>
              The pins have no role and no name. Some screen readers may say
              &ldquo;clickable&rdquo;, with no clue about what.
            </>,
            <>Opening a pin announces nothing.</>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations here, with the details closed or open. It can flag an
              unnamed button, but a <code>&lt;div&gt;</code> with a click handler
              does not look like a control to it, and no scanner knows that a list
              is missing. The{" "}
              <a href="#testing" className={demoLink}>
                testing section
              </a>{" "}
              starts with the question that does find this: can you finish the
              task without the map?
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: the list is the source of truth and the map mirrors it.      */
/* ------------------------------------------------------------------------ */

const SCALES = [0.6, 0.9, 1.4, 2.1]
const LIMIT_X = 260
const LIMIT_Y = 160
const PAN_PX = 80
const DIRECTIONS = [
  { id: "left", Icon: ArrowLeft, dx: -1, dy: 0 },
  { id: "up", Icon: ArrowUp, dx: 0, dy: -1 },
  { id: "down", Icon: ArrowDown, dx: 0, dy: 1 },
  { id: "right", Icon: ArrowRight, dx: 1, dy: 0 },
]

interface View {
  x: number
  y: number
  zoom: number
}

const limit = (value: number, max: number) => Math.min(Math.max(value, -max), max)

// Over a busy map one ring color is not enough: a light line inside a dark one shows on both.
const mapFocus =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-white focus-visible:ring-[6px] focus-visible:ring-slate-950"

const controlButton = cn(
  "inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-500 bg-white text-slate-900 hover:bg-slate-100 aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:text-slate-500 aria-disabled:hover:bg-white dark:border-slate-400 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 dark:aria-disabled:text-slate-400 dark:aria-disabled:hover:bg-slate-900",
  demoFocus,
)

function MapListStage() {
  const log = useDemoLog()
  const mapRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const markerRefs = useRef(new Map<string, HTMLButtonElement>())
  const drag = useRef<{ startX: number; startY: number; view: View; last: View; moved: boolean } | null>(null)
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 })
  const [selected, setSelected] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState("All four stores are listed. Choose one to see it on the map.")
  const hintId = useId()
  const popupTitleId = useId()
  const scale = SCALES[view.zoom]

  // Like a dialog: opening a pin moves focus into its details.
  useEffect(() => {
    if (openId) popupRef.current?.focus({ preventScroll: true })
  }, [openId])

  const inView = (next: View) => {
    const box = mapRef.current?.getBoundingClientRect()
    if (!box) return []
    return STORES.filter(
      (store) =>
        Math.abs(store.x - next.x) * SCALES[next.zoom] < box.width / 2 - 8 &&
        Math.abs(store.y - next.y) * SCALES[next.zoom] < box.height / 2 - 8,
    ).map((store) => store.name)
  }

  const moveTo = (next: View, what: string) => {
    const names = inView(next)
    const message = `${what} In view: ${names.length ? names.join(", ") : "no stores"}.`
    setView(next)
    // The same message twice in a row would not be announced, so vary it invisibly.
    setStatus((previous) => (previous === message ? `${message} ` : message))
    log(message)
  }

  const pan = (direction: (typeof DIRECTIONS)[number]) => {
    const x = limit(view.x + (direction.dx * PAN_PX) / scale, LIMIT_X)
    const y = limit(view.y + (direction.dy * PAN_PX) / scale, LIMIT_Y)
    const stuck = x === view.x && y === view.y
    moveTo({ ...view, x, y }, stuck ? `This is the ${direction.id} edge of the map.` : `Moved ${direction.id}.`)
  }

  const zoomBy = (step: number) => {
    const zoom = Math.min(Math.max(view.zoom + step, 0), SCALES.length - 1)
    moveTo({ ...view, zoom }, `${zoom === view.zoom ? "Still at zoom" : "Zoom"} level ${zoom + 1} of ${SCALES.length}.`)
  }

  const showOnMap = (store: Store) => {
    setOpenId(null)
    setSelected(store.id)
    moveTo({ ...view, x: store.x, y: store.y - 20 / scale }, `Map centered on ${fullName(store)}.`)
  }

  const openStore = (store: Store) => {
    setSelected(store.id)
    setOpenId(store.id)
    setView({ ...view, x: store.x, y: store.y + 24 / scale })
    // Focus is about to announce the details, so the last move's message just goes.
    setStatus("")
    log(`The pin for ${fullName(store)} opened its details.`)
  }

  const closeStore = (how: string) => {
    if (!openId) return
    markerRefs.current.get(openId)?.focus({ preventScroll: true })
    setOpenId(null)
    log(`${how} closed the details. Focus returned to the pin “${document.activeElement?.getAttribute("aria-label")}”`)
  }

  const onMarkerFocus = (store: Store) => {
    if (openId === store.id) return
    if (openId) setOpenId(null)
    if (inView(view).includes(store.name)) {
      log(`Focus moved to the pin “${markerRefs.current.get(store.id)?.getAttribute("aria-label")}”`)
      return
    }
    setView({ ...view, x: store.x, y: store.y })
    setStatus("")
    log(`Focus moved to the pin for ${fullName(store)}. It was out of view, so the map moved to show it.`)
    // The browser may have scrolled the page towards the pin's old position.
    requestAnimationFrame(() => mapRef.current?.scrollIntoView({ block: "nearest" }))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && openId) {
      event.preventDefault()
      closeStore("Escape")
      return
    }
    // Only while focus is on the map itself, so these keys mean nothing elsewhere (2.1.4).
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return
    const direction = DIRECTIONS.find((d) => event.key.toLowerCase() === `arrow${d.id}`)
    if (direction) pan(direction)
    else if (event.key === "+" || event.key === "=") zoomBy(1)
    else if (event.key === "-") zoomBy(-1)
    else return
    event.preventDefault()
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as Element).closest("button, [role=dialog]")) return
    drag.current = { startX: event.clientX, startY: event.clientY, view, last: view, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current
    if (!from) return
    const dx = event.clientX - from.startX
    const dy = event.clientY - from.startY
    if (!from.moved && Math.hypot(dx, dy) < 4) return
    from.moved = true
    setDragging(true)
    from.last = {
      ...from.view,
      x: limit(from.view.x - dx / scale, LIMIT_X),
      y: limit(from.view.y - dy / scale, LIMIT_Y),
    }
    setView(from.last)
  }

  const endDrag = (cancelled: boolean) => {
    const from = drag.current
    drag.current = null
    setDragging(false)
    if (!from?.moved) return
    // Cancelled means the browser took the touch to scroll the page, so undo the nudge.
    if (cancelled) setView(from.view)
    else moveTo(from.last, "Dragged.")
  }

  const glide = dragging ? "" : "motion-safe:transition-transform motion-safe:duration-200"

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Find a store</p>
      <div className="mt-3 grid gap-5 sm:grid-cols-[12.5rem_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[12.5rem_minmax(0,1fr)]">
        <ul role="list" aria-label="Acme Coffee stores" className="space-y-2">
          {STORES.map((store, i) => {
            const current = selected === store.id
            return (
              <li
                key={store.id}
                className={cn(
                  "rounded-md border border-l-4 py-2 pl-2.5 pr-2",
                  current
                    ? "border-blue-700 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/50"
                    : "border-slate-300 dark:border-slate-700",
                )}
              >
                <h3 className="text-sm font-semibold">
                  {i + 1}. {fullName(store)}
                </h3>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {store.address}, {store.distance}
                  <br />
                  {store.hours}
                </p>
                <button
                  type="button"
                  aria-current={current ? "true" : undefined}
                  onClick={() => showOnMap(store)}
                  className={cn(
                    "mt-1 inline-flex min-h-8 items-center gap-1.5 rounded text-sm",
                    demoLink,
                    demoFocus,
                  )}
                >
                  {current ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    Show on map<span className="sr-only">: {fullName(store)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="min-w-0">
          <div
            ref={mapRef}
            role="group"
            aria-label="Map of Acme Coffee stores"
            aria-describedby={hintId}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => endDrag(false)}
            onPointerCancel={() => endDrag(true)}
            onFocus={(event) => {
              if (event.target === event.currentTarget && event.target.matches(":focus-visible")) {
                log("Focus moved to the map. Arrow keys move it, plus and minus zoom.")
              }
            }}
            className={cn(
              "relative h-80 touch-pan-y select-none overflow-clip rounded-md border border-slate-500 dark:border-slate-400",
              dragging ? "cursor-grabbing" : "cursor-grab",
              MAP_COLORS,
              demoFocus,
            )}
          >
            <svg
              aria-hidden="true"
              focusable="false"
              width="1"
              height="1"
              className={cn("pointer-events-none absolute left-1/2 top-1/2 overflow-visible", glide)}
              style={
                {
                  "--map-scale": scale,
                  transformOrigin: "0 0",
                  transform: `translate(${-view.x * scale}px, ${-view.y * scale}px) scale(${scale})`,
                } as CSSProperties
              }
              dangerouslySetInnerHTML={{ __html: MAP_ART }}
            />
            {STORES.map((store, i) => {
              const current = selected === store.id
              return (
                <div key={store.id}>
                  <button
                    ref={(node) => {
                      if (node) markerRefs.current.set(store.id, node)
                      else markerRefs.current.delete(store.id)
                    }}
                    type="button"
                    aria-label={`${i + 1}. ${fullName(store)}, ${store.address}. ${store.hours}. Show details.`}
                    aria-haspopup="dialog"
                    aria-current={current ? "true" : undefined}
                    onFocus={() => onMarkerFocus(store)}
                    onClick={() => openStore(store)}
                    className={cn(
                      "absolute left-1/2 top-1/2 flex h-11 w-10 cursor-pointer justify-center rounded-md",
                      current && "z-[1]",
                      glide,
                      mapFocus,
                    )}
                    style={{
                      transform: `translate(${(store.x - view.x) * scale}px, ${(store.y - view.y) * scale}px) translate(-50%, -100%)`,
                    }}
                  >
                    {/* Open is a solid pin and closed is a hollow one, so color is never the only sign. */}
                    <svg viewBox="0 0 32 44" className="h-11 w-8" aria-hidden="true" focusable="false">
                      <path
                        d="M16 42C9 31 3 24 3 15a13 13 0 0 1 26 0c0 9-6 16-13 27z"
                        strokeWidth={store.open ? 2 : 3}
                        strokeDasharray={store.open ? undefined : "5 2.5"}
                        className={cn(
                          store.open
                            ? "fill-blue-800 stroke-white dark:fill-blue-200 dark:stroke-slate-950"
                            : "fill-white stroke-slate-900 dark:fill-slate-950 dark:stroke-white",
                        )}
                      />
                      {current ? (
                        <circle
                          cx="16"
                          cy="15"
                          r="10"
                          fill="none"
                          strokeWidth="2"
                          className={
                            store.open ? "stroke-white dark:stroke-slate-950" : "stroke-slate-900 dark:stroke-white"
                          }
                        />
                      ) : null}
                      <text
                        x="16"
                        y="20"
                        textAnchor="middle"
                        className={cn(
                          "text-sm font-bold",
                          store.open ? "fill-white dark:fill-slate-950" : "fill-slate-900 dark:fill-white",
                        )}
                      >
                        {i + 1}
                      </text>
                    </svg>
                  </button>
                  {openId === store.id ? (
                    <div
                      ref={popupRef}
                      role="dialog"
                      aria-labelledby={popupTitleId}
                      tabIndex={-1}
                      onFocus={(event) => {
                        if (event.target === event.currentTarget) {
                          log(`Focus moved into the “${fullName(store)}” details.`)
                        }
                      }}
                      className={cn(
                        "absolute inset-x-2 bottom-2 z-10 cursor-auto select-text rounded-md border border-slate-500 bg-white p-3 text-sm shadow-lg dark:border-slate-400 dark:bg-slate-950",
                        demoFocus,
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 id={popupTitleId} className="font-semibold">
                          {fullName(store)}
                        </h4>
                        <button
                          type="button"
                          aria-label="Close"
                          onClick={() => closeStore("The Close button")}
                          className={cn(
                            "-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800",
                            demoFocus,
                          )}
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        {store.address}. {store.hours}.
                      </p>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>

          <div role="group" aria-label="Map controls" className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Zoom out"
                aria-disabled={view.zoom === 0}
                onClick={() => zoomBy(-1)}
                className={controlButton}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                aria-disabled={view.zoom === SCALES.length - 1}
                onClick={() => zoomBy(1)}
                className={controlButton}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex gap-1">
              {DIRECTIONS.map((direction) => (
                <button
                  key={direction.id}
                  type="button"
                  aria-label={`Move ${direction.id}`}
                  onClick={() => pan(direction)}
                  className={controlButton}
                >
                  <direction.Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <p role="status" className="mt-2 min-h-10 text-sm leading-snug">
            {status}
          </p>
          <p id={hintId} className="mt-1 text-xs leading-relaxed text-muted-foreground">
            With focus on the map, arrow keys move it and + and - zoom. Solid pins are open now, dashed pins are closed.
          </p>
        </div>
      </div>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the map is the only way to find a store.               */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Find a store</h3>
  <p class="muted">Drag the map to explore. <a href="#order">Order online</a></p>
  <div class="map" id="map">
    <svg id="art" width="1" height="1">${MAP_ART}</svg>
    ${STORES.map((store, i) => `<div class="pin ${store.open ? "yes" : "no"}" data-i="${i}"></div>`).join("\n    ")}
    <div class="bubble" id="bubble" hidden><div><div class="name" id="name"></div><div id="hours"></div></div><span class="x" id="x">×</span></div>
  </div>
  <p class="after"><a href="#contact">Contact us</a></p>
</div>
`

const BROKEN_CSS = `
.map { --land: #e8edf3; --park: #bbdfc2; --water: #a5cdf0; --road: #ffffff; --road-edge: #94a3b8; --label: #334155; --halo: #ffffff;
  position: relative; height: 320px; overflow: clip; border: 1px solid var(--control); border-radius: 6px;
  cursor: grab; user-select: none; -webkit-user-select: none; touch-action: pan-y; }
.dark .map { --land: #1e293b; --park: #1c4532; --water: #1e4a78; --road: #334155; --road-edge: #64748b; --label: #e2e8f0; --halo: #0f172a; }
.map svg { position: absolute; left: 50%; top: 50%; overflow: visible; transform-origin: 0 0; }
.pin { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -28px 0 0 -11px; cursor: pointer;
  border: 2px solid #ffffff; border-radius: 50% 50% 50% 0; rotate: -45deg; box-shadow: 0 1px 3px rgb(0 0 0 / 0.5); }
.yes { background: #15803d; } .no { background: #b91c1c; }
.bubble { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; justify-content: space-between; gap: 8px; padding: 10px 12px;
  font-size: 14px; cursor: auto; border: 1px solid var(--control); border-radius: 6px; background: var(--bg); }
.name { font-weight: 600; } .x { font-size: 22px; line-height: 1; padding: 2px 6px; cursor: pointer; }
.after { margin: 12px 0 0; }
`

const BROKEN_SCRIPT = `
(function () {
  var STORES = ${JSON.stringify(STORES.map(({ name, hours, x, y }) => ({ name, hours, x, y })))};
  var map = document.getElementById("map");
  var art = document.getElementById("art");
  var bubble = document.getElementById("bubble");
  var pins = [].slice.call(document.querySelectorAll(".pin"));
  var view = { x: 0, y: 0, s: 0.9 };
  var drag = null;

  function draw() {
    art.style.setProperty("--map-scale", view.s);
    art.style.transform = "translate(" + -view.x * view.s + "px," + -view.y * view.s + "px) scale(" + view.s + ")";
    pins.forEach(function (pin, i) {
      pin.style.translate = (STORES[i].x - view.x) * view.s + "px " + (STORES[i].y - view.y) * view.s + "px";
    });
  }
  draw();

  function clamp(v, max) { return Math.min(Math.max(v, -max), max); }
  map.addEventListener("pointerdown", function (event) {
    if (event.target.closest(".pin, .bubble")) return;
    drag = { x: event.clientX, y: event.clientY, from: view, moved: false };
    map.setPointerCapture(event.pointerId);
  });
  map.addEventListener("pointermove", function (event) {
    if (!drag) return;
    var dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.moved = true;
    view = { x: clamp(drag.from.x - dx / view.s, ${LIMIT_X}), y: clamp(drag.from.y - dy / view.s, ${LIMIT_Y}), s: view.s };
    draw();
  });
  function stop() {
    if (drag && drag.moved) demoLog("Dragged the map. Dragging is the only way to move it.");
    drag = null;
  }
  map.addEventListener("pointerup", stop);
  map.addEventListener("pointercancel", stop);
  map.addEventListener("dblclick", function (event) {
    if (event.target.closest(".pin, .bubble")) return;
    view = { x: view.x, y: view.y, s: view.s >= 2 ? 0.9 : view.s * 1.5 };
    draw();
    demoLog("Double-click zoomed the map. There is no button for it.");
  });

  pins.forEach(function (pin, i) {
    pin.addEventListener("click", function () {
      document.getElementById("name").textContent = "Acme Coffee, " + STORES[i].name;
      document.getElementById("hours").textContent = STORES[i].hours;
      bubble.hidden = false;
      demoLog("The pin opened its details. Focus is on " + demoDescribe(document.activeElement) + ", not in the details.");
    });
  });
  document.getElementById("x").addEventListener("click", function () {
    bubble.hidden = true;
    demoLog("The \\u00d7 closed the details, but only for mouse and touch users.");
  });

  document.addEventListener("focusin", function (event) {
    var past = event.target.getAttribute("href") === "#contact";
    demoLog("Focus moved to the " + demoDescribe(event.target) + (past ? ". It went past the map and all " + pins.length + " pins." : "."));
  });
  document.addEventListener("keydown", function (event) {
    if (event.key.indexOf("Arrow") === 0 || event.key === "+" || event.key === "-") {
      demoLog(event.key.replace("Arrow", "") + " key: the map did not move. It only listens for dragging and double-clicks.");
    } else if (event.key === "Escape" && !bubble.hidden) {
      demoLog("Escape: the details are still open.");
    }
  });
})();
`

function DragOnlyStage() {
  return (
    <BrokenExample title="Broken map example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={470} />
  )
}
