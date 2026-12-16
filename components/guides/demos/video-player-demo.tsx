"use client"

import Link from "next/link"
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
} from "react"
import { Captions, Check, Pause, Play, RotateCcw, RotateCw } from "lucide-react"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-video-player: the custom player from section
 * 5 (real buttons, a slider seek bar, a captions toggle, shortcuts that belong
 * to the player) against div controls with page-wide shortcuts, in a sandboxed
 * frame. There is no media file. Both play a short drawn scene from a timer,
 * only after the reader presses play, and the demo says so.
 */

const DURATION = 24

interface Cue {
  from: number
  to: number
  speaker?: string
  text: string
  /** What the picture shows, for the descriptive transcript. */
  visual?: string
}

// Captions and transcript come from this one list, so they cannot disagree.
const CUES: Cue[] = [
  { from: 0, to: 3, text: "[upbeat music]", visual: "A title card: Fixing the checkout flow." },
  {
    from: 3,
    to: 8,
    speaker: "Dana",
    text: "Welcome back. Today we're fixing the checkout flow.",
    visual: "Dana sits beside a screen showing a form with one field, Email, and a Place order button.",
  },
  { from: 8, to: 11, text: "[keyboard clicking]", visual: "She types sam@example into the Email field." },
  {
    from: 11,
    to: 15,
    speaker: "Dana",
    text: "Notice the error appears here, right under the field.",
    visual: "Below the field: Enter a full email address. The pointer moves to it.",
  },
  { from: 15, to: 18, text: "[keyboard clicking]", visual: "She finishes the address: sam@example.com." },
  {
    from: 18,
    to: 22,
    speaker: "Dana",
    text: "A full address clears the error, and the order goes through.",
    visual: "The error disappears, the pointer moves to Place order, and the screen says Order placed.",
  },
  { from: 22, to: DURATION, text: "[upbeat music]" },
]

const captionText = (cue: Cue) => (cue.speaker ? `${cue.speaker}: ${cue.text}` : cue.text)
const clock = (seconds: number) => `0:${String(Math.floor(seconds)).padStart(2, "0")}`

// Pointer keyframes: [second, x, y].
const POINTER = [
  [0, 420, 150],
  [8, 420, 150],
  [9, 372, 112],
  [11, 372, 112],
  [12, 384, 130],
  [18, 384, 130],
  [19, 300, 186],
]

// Both players draw this scene. Everything that moves is a CSS variable set from the time.
const SCENE_ART = `
<rect width="480" height="270" fill="#e2e8f0"/><rect y="226" width="480" height="44" fill="#b08968"/>
<path d="M46 226c0-42 20-60 52-60s52 18 52 60z" fill="#7c3aed"/><rect x="88" y="140" width="20" height="34" rx="8" fill="#b4764a"/>
<ellipse cx="98" cy="116" rx="30" ry="34" fill="#c68a5c"/><path d="M62 124c-6-46 16-58 38-56 28 2 40 24 34 56-6-20-16-30-32-32-18 2-32 10-40 32z" fill="#1e1b2e"/>
<circle cx="87" cy="116" r="3" fill="#1e1b2e"/><circle cx="110" cy="116" r="3" fill="#1e1b2e"/>
<ellipse cx="98" cy="133" rx="8" ry="4" fill="#5b1a1a" style="transform-box:fill-box;transform-origin:center;transform:scaleY(var(--talk))"/>
<rect x="196" y="30" width="260" height="178" rx="10" fill="#0f172a"/><rect x="204" y="38" width="244" height="162" rx="4" fill="#ffffff"/><path d="M306 208h40l8 18h-56z" fill="#475569"/>
<g font-family="ui-sans-serif, system-ui, sans-serif" fill="#0f172a"><text x="220" y="62" font-size="15" font-weight="700">Checkout</text><text x="220" y="84" font-size="11">Email</text>
<rect x="220" y="90" width="212" height="26" rx="4" fill="#ffffff" stroke="#64748b"/><text x="228" y="107" font-family="ui-monospace, monospace" font-size="13" textLength="117">sam@example.com</text>
<rect x="228" y="93" width="200" height="20" fill="#ffffff" style="transform-box:fill-box;transform-origin:right;transform:scaleX(var(--untyped))"/>
<g style="opacity:var(--error)"><rect x="220" y="90" width="212" height="26" rx="4" fill="none" stroke="#b91c1c" stroke-width="2.5"/><circle cx="226" cy="131" r="6" fill="#b91c1c"/><text x="226" y="135" font-size="10" font-weight="700" text-anchor="middle" fill="#ffffff">!</text><text x="237" y="135" font-size="11" fill="#991b1b">Enter a full email address</text></g>
<rect x="220" y="160" width="104" height="28" rx="5" fill="#1d4ed8"/><text x="272" y="178" font-size="12" font-weight="600" text-anchor="middle" fill="#ffffff">Place order</text>
<g style="opacity:var(--placed)"><rect x="204" y="38" width="244" height="162" rx="4" fill="#ffffff"/><circle cx="326" cy="100" r="22" fill="#15803d"/><path d="M315 100l8 8 14-16" fill="none" stroke="#ffffff" stroke-width="4"/><text x="326" y="148" font-size="16" font-weight="700" text-anchor="middle">Order placed</text></g></g>
<path d="M0 0v18l5-5 4 8 4-2-4-8h7z" fill="#0f172a" stroke="#ffffff" stroke-width="1.5" style="transform:translate(var(--px),var(--py))"/>
<g style="opacity:var(--title)"><rect width="480" height="270" fill="#312e81"/><text x="240" y="132" font-family="ui-sans-serif, system-ui, sans-serif" font-size="24" font-weight="700" text-anchor="middle" fill="#ffffff">Fixing the checkout flow</text><text x="240" y="160" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" text-anchor="middle" fill="#c7d2fe">with Dana</text></g>
`

/**
 * The scene at a moment, as CSS variables. Self-contained on purpose: the
 * broken player repeats the same sums in its own script.
 */
function sceneAt(time: number, stills: boolean): CSSProperties {
  // With reduced motion the picture holds each cue's finished state and changes once per cue.
  const t = stills ? (CUES.find((cue) => time < cue.to) ?? CUES[CUES.length - 1]).to - 0.01 : time
  const progress = (from: number, to: number) => Math.min(Math.max((t - from) / (to - from), 0), 1)
  const next = POINTER.findIndex(([at]) => at > t)
  const b = next === -1 ? POINTER[POINTER.length - 1] : POINTER[next]
  const a = next === -1 ? b : POINTER[next - 1]
  const p = a === b ? 1 : (t - a[0]) / (b[0] - a[0])
  const speaking = CUES.some((cue) => cue.speaker && t >= cue.from && t < cue.to)
  return {
    "--title": t < 3 ? 1 : 0,
    // A white cover shrinks off the typed address, one 7.8-unit letter at a time.
    "--untyped": 1 - ((Math.round(progress(8, 10.8) * 11) + Math.round(progress(15, 17.6) * 4)) * 7.8) / 200,
    "--error": t >= 11 && t < 18 ? 1 : 0,
    "--placed": t >= 19.6 ? 1 : 0,
    "--talk": speaking && !stills ? (Math.floor(t * 4) % 2 ? 1 : 0.35) : 0.35,
    "--px": `${a[1] + (b[1] - a[1]) * p}px`,
    "--py": `${a[2] + (b[2] - a[2]) * p}px`,
  } as CSSProperties
}

const LETTERS = ["k", "j", "l", "c"]

const seconds = (n: number) => `${n} ${n === 1 ? "second" : "seconds"}`
const position = (n: number) => `${seconds(n)} of ${DURATION}`

export function VideoPlayerDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Player, Built Two Ways"
      intro={
        <>
          <p>
            Section 5 lists what you owe once you replace{" "}
            <a href="#the-player" className={demoLink}>
              the browser&apos;s own controls
            </a>
            . Here is that custom player built to the list, next to one with the
            same buttons, the same shortcuts and none of the groundwork.
          </p>
          <p>
            <strong className="text-slate-900 dark:text-white">
              There is no video file and no sound here.
            </strong>{" "}
            A 24-second drawn scene runs from a timer, so the players have
            something to control, and the captions carry what its soundtrack
            would say. It starts only when you press play. If your system asks
            for reduced motion, the picture changes in steps instead of moving.
          </p>
        </>
      }
      steps={[
        <>
          Using only the keyboard, find <strong>Play</strong> and start the
          scene.
        </>,
        <>Turn the captions on.</>,
        <>Go back to the beginning, then jump to 10 seconds.</>,
        <>
          While it plays, type <strong>quick look</strong> in{" "}
          <strong>Your comment</strong>. Watch the player as you type.
        </>,
      ]}
      versions={[
        {
          id: "native-controls",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>Real buttons, a native slider and shortcuts that stay inside the player.</strong>{" "}
              For most pages <code>&lt;video controls&gt;</code> is still the
              better choice. This is the work it saves you.
            </>
          ),
          stage: <AccessiblePlayer />,
          keyboard: [
            <>
              Every control is a tab stop, and the buttons work with{" "}
              <kbd>Enter</kbd> or <kbd>Space</kbd>.
            </>,
            <>
              On the seek slider, the arrow keys move one second and{" "}
              <kbd>Home</kbd> and <kbd>End</kbd> jump to either end. The two
              5-second buttons do the same job for anyone who cannot drag.
            </>,
            <>
              <kbd>K</kbd>, <kbd>J</kbd>, <kbd>L</kbd> and <kbd>C</kbd> work only
              while focus is inside the player. In the comment field they are
              letters.
            </>,
          ],
          screenReader: [
            <>
              The play button changes its name from &ldquo;Play&rdquo; to
              &ldquo;Pause&rdquo;. Captions is a toggle button, so its state is
              read with its name, typically as &ldquo;pressed&rdquo; or
              &ldquo;on&rdquo;.
            </>,
            <>
              The slider typically reads &ldquo;Seek, 10 seconds of 24&rdquo;, then
              just &ldquo;11 seconds&rdquo; as you move it. Without its{" "}
              <code>aria-valuetext</code> you would hear a bare number or a
              percentage. While the scene plays, the text holds still if you are on
              the slider, so it does not talk over the sound.
            </>,
            <>
              On Windows, a screen reader in browse mode typically keeps letter
              keys for itself, so the shortcuts may not reach the player. The
              buttons always do the same job.
            </>,
            <>
              The transcript below the player has the speech, the sounds and what
              is on screen, ready before anything plays.
            </>,
          ],
        },
        {
          id: "div-controls",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>Div controls, with shortcuts on the whole page.</strong>{" "}
              It runs in a sandboxed frame and works well with a mouse. The
              shortcuts were added to help keyboard users.
            </>
          ),
          stage: <BrokenPlayerStage />,
          keyboard: [
            <>
              The first <kbd>Tab</kbd> goes to <strong>Your comment</strong>.
              Play, seek and captions are <code>&lt;div&gt;</code> elements, so
              there is no reaching them.
            </>,
            <>
              Typing <strong>quick look</strong> switches the captions at the c,
              plays or pauses at each k, and jumps forward at the l. Every letter
              also lands in the comment.
            </>,
            <>
              Nothing on the page mentions the shortcuts, and nothing turns them
              off.
            </>,
          ],
          screenReader: [
            <>
              The controls are drawings with no role, name or state, so typically
              they are skipped without a word. Some screen readers may say
              &ldquo;clickable&rdquo;, with no clue about what.
            </>,
            <>
              Captions being on is shown by a change of colour alone, which is
              never announced.
            </>,
            <>There is no transcript to fall back on.</>,
          ],
          note: (
            <>
              <strong>Why the shortcuts matter:</strong> this fails{" "}
              <Link href="/wcag/2-1-4" className={demoLink}>
                2.1.4 Character Key Shortcuts
              </Link>
              , a level A criterion. It protects people whose speech software can
              turn spoken words into key presses, as well as anyone who types or
              hits keys by accident. A single-key shortcut
              must be possible to turn off or remap, or work only while its
              component has focus. axe-core reports no violations for this
              version.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: the custom player section 5 describes.                       */
/* ------------------------------------------------------------------------ */

const REDUCED = "(prefers-reduced-motion: reduce)"
const subscribeToMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

const controlButton = cn(
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-slate-500 bg-white px-3 text-sm font-medium text-slate-900 hover:bg-slate-100 dark:border-slate-400 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800",
  demoFocus,
)

function AccessiblePlayer() {
  const log = useDemoLog()
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [captions, setCaptions] = useState(false)
  const timeRef = useRef(0)
  const seekRef = useRef<HTMLInputElement>(null)
  const [spoken, setSpoken] = useState(position(0))
  const stills = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(REDUCED).matches, () => false)
  const commentId = useId()

  // The slider's spoken text follows APG's media seek slider: the total is said on
  // arrival and left out while the value changes. Playback does not change the
  // text while the slider has focus, or it could be read out every second.
  const seekTo = useCallback((next: number, playback = false) => {
    timeRef.current = Math.min(Math.max(next, 0), DURATION)
    setTime(timeRef.current)
    const at = Math.floor(timeRef.current)
    const onSlider = document.activeElement === seekRef.current
    if (!onSlider) setSpoken(position(at))
    else if (!playback) setSpoken(seconds(at))
  }, [])

  // The timer stands in for the media element's clock. It runs only between play and pause.
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      seekTo(timeRef.current + (now - last) / 1000, true)
      last = now
      if (timeRef.current >= DURATION) {
        setPlaying(false)
        log("The scene reached its end and stopped. It does not loop.")
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [playing, seekTo, log])

  const toggle = (how: string) => {
    if (!playing && timeRef.current >= DURATION) seekTo(0)
    setPlaying(!playing)
    log(
      playing
        ? `${how}: paused at ${clock(time)}. The button's name is now “Play”.`
        : `${how}: playing. The button's name is now “Pause”.`,
    )
  }

  const jump = (seconds: number, how: string) => {
    seekTo(timeRef.current + seconds)
    log(`${how}: moved to ${clock(timeRef.current)}.`)
  }

  const toggleCaptions = (how: string) => {
    setCaptions(!captions)
    log(`${how}: captions ${captions ? "off" : "on"}, and the button reports it with aria-pressed.`)
  }

  // Attached to the player, not the document: focus has to be inside for these to fire (2.1.4).
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (!LETTERS.includes(key)) return
    // Also stops a browser's find-as-you-type from opening on the same key.
    event.preventDefault()
    if (key === "j") jump(-5, "J")
    else if (key === "l") jump(5, "L")
    // Holding a key down should not flick a toggle on and off.
    else if (event.repeat) return
    else if (key === "k") toggle("K")
    else toggleCaptions("C")
  }

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target.matches(":focus-visible")) log(`Focus moved to the ${describeElement(event.target)}, in the player.`)
  }

  const second = Math.floor(time)
  const cue = CUES.find((c) => time >= c.from && time < c.to)

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Episode 12: fixing the checkout flow</p>

      <div
        role="group"
        aria-label="Video player: fixing the checkout flow"
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        // Safari does not focus a button when it is clicked, and the shortcuts need focus in the player.
        onClick={(event) => (event.target as Element).closest("button")?.focus()}
        className="mt-3 overflow-hidden rounded-md border border-slate-500 bg-slate-50 dark:border-slate-400 dark:bg-slate-900"
      >
        <div className="relative aspect-video bg-slate-900">
          <svg
            viewBox="0 0 480 270"
            role="img"
            aria-label="Drawn scene. The transcript below the player describes it."
            className="block h-full w-full"
            style={sceneAt(time, stills)}
            dangerouslySetInnerHTML={{ __html: SCENE_ART }}
          />
          {captions && cue ? (
            <p
              data-caption=""
              className="absolute inset-x-3 bottom-2 mx-auto w-fit max-w-md rounded bg-black/90 px-2.5 py-1 text-center text-sm font-medium leading-snug text-white"
            >
              {captionText(cue)}
            </p>
          ) : null}
        </div>

        <div className="p-2 sm:p-3">
          <input
            ref={seekRef}
            type="range"
            min={0}
            max={DURATION}
            step={1}
            value={second}
            aria-label="Seek"
            aria-valuetext={spoken}
            onChange={(event) => {
              seekTo(Number(event.target.value))
              log(`The seek slider moved to “${seconds(timeRef.current)}”.`)
            }}
            onBlur={() => setSpoken(position(Math.floor(timeRef.current)))}
            className={cn("block h-7 w-full cursor-pointer accent-blue-700 dark:accent-blue-400", demoFocus)}
          />
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => toggle(playing ? "Pause" : "Play")} className={cn(controlButton, "w-24")}>
              {playing ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" aria-label="Back 5 seconds" onClick={() => jump(-5, "Back 5 seconds")} className={controlButton}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span aria-hidden="true">5</span>
            </button>
            <button type="button" aria-label="Forward 5 seconds" onClick={() => jump(5, "Forward 5 seconds")} className={controlButton}>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span aria-hidden="true">5</span>
            </button>
            <button
              type="button"
              aria-pressed={captions}
              onClick={() => toggleCaptions("Captions")}
              className={cn(
                controlButton,
                captions &&
                  "border-slate-900 bg-slate-900 text-white hover:bg-slate-800 dark:border-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200",
              )}
            >
              {captions ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Captions className="h-4 w-4" aria-hidden="true" />
              )}
              Captions
            </button>
            <span className="text-sm tabular-nums text-slate-700 dark:text-slate-300">
              {clock(time)} / {clock(DURATION)}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            With focus in the player: <kbd>K</kbd> play or pause, <kbd>J</kbd> back 5 seconds, <kbd>L</kbd> forward 5
            seconds, <kbd>C</kbd> captions.
          </p>
        </div>
      </div>

      <details className="mt-2">
        <summary className={cn("w-fit cursor-pointer rounded py-2 text-sm", demoLink, demoFocus)}>
          Read the transcript
        </summary>
        <ol className="mt-1 space-y-2 text-sm leading-relaxed">
          {CUES.map((c) => (
            <li key={c.from}>
              {c.visual ? <span className="block text-slate-700 dark:text-slate-300">On screen: {c.visual}</span> : null}
              {c.speaker ? <strong>{c.speaker}: </strong> : null}
              {c.text}
            </li>
          ))}
        </ol>
      </details>

      <label htmlFor={commentId} className="mt-3 block text-sm font-medium">
        Your comment
      </label>
      <input
        id={commentId}
        type="text"
        autoComplete="off"
        onKeyDown={(event) => {
          if (LETTERS.includes(event.key.toLowerCase()) && !event.ctrlKey && !event.metaKey) {
            log(`You typed “${event.key}” in “Your comment”. The player ignored it, because focus is outside the player.`)
          }
        }}
        className={cn(
          "mt-1 block h-10 w-full rounded-md border border-slate-500 bg-white px-3 text-base dark:border-slate-400 dark:bg-slate-950 sm:text-sm",
          demoFocus,
        )}
      />
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: div controls, and shortcuts that listen to the page.   */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Episode 12: fixing the checkout flow</h3>
  <div class="player">
    <div class="screen">
      <svg id="scene" viewBox="0 0 480 270" aria-hidden="true">${SCENE_ART}</svg>
      <div class="caption" id="caption" hidden></div>
    </div>
    <div class="track" id="track"><div class="line"><div class="fill" id="fill"></div></div></div>
    <div class="bar">
      <div class="ctl" id="play"><svg width="20" height="20" viewBox="0 0 20 20"><path id="icon" d="M5 3l12 7-12 7z" fill="currentColor"/></svg></div>
      <div class="ctl" id="cc"><svg width="24" height="20" viewBox="0 0 24 20"><path d="M2 2h20v16H2zM6 8h5M6 12h3M14 8h4M12 12h6" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>
      <div class="time" id="time">0:00 / ${clock(DURATION)}</div>
    </div>
  </div>
  <label for="comment">Your comment</label>
  <input id="comment" type="text" autocomplete="off">
</div>
`

const BROKEN_CSS = `
h3 { font-size: 18px; margin-bottom: 12px; }
.player { border: 1px solid var(--control); border-radius: 6px; overflow: hidden; background: var(--surface); }
.screen { position: relative; aspect-ratio: 16 / 9; } .screen svg { display: block; width: 100%; height: 100%; }
.caption { position: absolute; left: 12px; right: 12px; bottom: 8px; width: fit-content; max-width: 28rem; margin: 0 auto; padding: 4px 10px;
  border-radius: 4px; text-align: center; font-size: 14px; line-height: 1.4; background: #000000; color: #ffffff; }
.track { padding: 14px 12px 8px; cursor: pointer; } .line { height: 5px; border-radius: 3px; background: var(--control); }
.fill { width: 0; height: 100%; border-radius: 3px; background: var(--accent); }
.bar { display: flex; align-items: center; gap: 8px; padding: 0 8px 8px; }
.ctl { display: grid; place-items: center; width: 40px; height: 40px; cursor: pointer; } .ctl.on { color: var(--accent); }
.time { font-size: 14px; color: var(--muted); }
`

const BROKEN_SCRIPT = `
(function () {
  var CUES = ${JSON.stringify(CUES.map((cue) => ({ from: cue.from, to: cue.to, speaks: !!cue.speaker, text: captionText(cue) })))};
  var POINTER = ${JSON.stringify(POINTER)};
  var END = ${DURATION};
  var stills = matchMedia("${REDUCED}").matches;
  var $ = function (id) { return document.getElementById(id); };
  var time = 0, timer = 0, captions = false;

  function clock(s) { return "0:" + ("0" + Math.floor(s)).slice(-2); }
  function part(t, a, b) { return Math.min(Math.max((t - a) / (b - a), 0), 1); }
  function draw() {
    var cue = CUES.filter(function (c) { return time >= c.from && time < c.to; })[0];
    var t = stills ? (cue || CUES[CUES.length - 1]).to - 0.01 : time;
    var i = 1;
    while (i < POINTER.length - 1 && POINTER[i][0] <= t) i++;
    var a = POINTER[i - 1], b = POINTER[i], p = part(t, a[0], b[0]);
    var vars = {
      title: t < 3 ? 1 : 0, error: t >= 11 && t < 18 ? 1 : 0, placed: t >= 19.6 ? 1 : 0,
      untyped: 1 - (Math.round(part(t, 8, 10.8) * 11) + Math.round(part(t, 15, 17.6) * 4)) * 7.8 / 200,
      talk: !stills && cue && cue.speaks && Math.floor(t * 4) % 2 ? 1 : 0.35,
      px: a[1] + (b[1] - a[1]) * p + "px", py: a[2] + (b[2] - a[2]) * p + "px"
    };
    for (var name in vars) $("scene").style.setProperty("--" + name, vars[name]);
    $("caption").hidden = !captions || !cue;
    if (cue) $("caption").textContent = cue.text;
    $("fill").style.width = time / END * 100 + "%";
    $("time").textContent = clock(time) + " / " + clock(END);
    $("icon").setAttribute("d", timer ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 3l12 7-12 7z");
    $("cc").className = captions ? "ctl on" : "ctl";
  }

  function stop() { clearInterval(timer); timer = 0; }
  function toggle() {
    if (timer) { stop(); draw(); return "the video paused"; }
    if (time >= END) time = 0;
    var last = performance.now();
    timer = setInterval(function () {
      var now = performance.now();
      time = Math.min(time + (now - last) / 1000, END);
      last = now;
      if (time >= END) stop();
      draw();
    }, 100);
    draw();
    return "the video started playing";
  }
  function jump(by) {
    time = Math.min(Math.max(time + by, 0), END);
    draw();
    return "the video jumped to " + clock(time);
  }
  function toggleCaptions() { captions = !captions; draw(); return "captions turned " + (captions ? "on" : "off"); }

  $("play").addEventListener("click", function () { demoLog("Clicked the play icon: " + toggle() + "."); });
  $("cc").addEventListener("click", function () { demoLog("Clicked the captions icon: " + toggleCaptions() + ". Only its colour changed."); });
  $("track").addEventListener("click", function (event) {
    var line = $("track").firstElementChild.getBoundingClientRect();
    demoLog("Clicked the bar: " + jump((event.clientX - line.left) / line.width * END - time) + ".");
  });

  // The mistake: this hears every key on the page, including the ones meant for the comment field.
  document.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var key = event.key.toLowerCase();
    var did = key === "k" ? toggle() : key === "j" ? jump(-5) : key === "l" ? jump(5) : key === "c" ? toggleCaptions() : "";
    if (!did) return;
    demoLog(document.activeElement === $("comment")
      ? "You typed \\u201c" + event.key + "\\u201d in \\u201cYour comment\\u201d, and " + did + "."
      : "The " + event.key + " key: " + did + ".");
  });
  document.addEventListener("focusin", function (event) {
    demoLog("Focus moved to the " + demoDescribe(event.target) + ". Play, seek and captions were all skipped.");
  });
  draw();
})();
`

function BrokenPlayerStage() {
  return (
    <BrokenExample
      title="Broken video player example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={370}
    />
  )
}
