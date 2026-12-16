"use client"

import { useId, useRef, useState, type CSSProperties } from "react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-slider: native range inputs with
 * aria-valuetext (sections 2 and 4 of the guide), against the drag-only <div>
 * slider from its opening section, run in a sandboxed frame.
 */
export function SliderDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Slider, Built Two Ways"
      intro={
        <>
          <p>
            Two filters for a place to stay: a price limit, and a quality scale
            where the numbers 1 to 4 stand for words. The first version uses{" "}
            <code>&lt;input type=&quot;range&quot;&gt;</code> from{" "}
            <a href="#native-path" className={demoLink}>
              section 2
            </a>{" "}
            with <code>aria-valuetext</code>. The second is the slider people
            rebuild from <code>&lt;div&gt;</code>s and mouse events.
          </p>
          <p>
            The log beside each example records the value after every key and
            click, in the words assistive technology is given.
          </p>
        </>
      }
      steps={[
        <>
          Press <kbd>Tab</kbd>. Does focus stop on <strong>Price limit</strong>?
        </>,
        <>
          Press <kbd>Right Arrow</kbd>, then <kbd>Page Up</kbd>,{" "}
          <kbd>Home</kbd> and <kbd>End</kbd>.
        </>,
        <>
          With a mouse, click a point on the track once. Do not drag.
        </>,
        <>
          Tab to <strong>Quality</strong> and press <kbd>Right Arrow</kbd>.
        </>,
        <>
          Press <strong>Show stays</strong>.
        </>,
      ]}
      versions={[
        {
          id: "native-range",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                Two native range inputs, each with a <code>&lt;label&gt;</code>{" "}
                and an <code>aria-valuetext</code>.
              </strong>{" "}
              The browser supplies the slider role, every key and the click on
              the track. The script only turns numbers into words.
            </>
          ),
          stage: <NativeRangeStage />,
          keyboard: [
            <>
              Each slider is one Tab stop. The arrows move it one step:{" "}
              <strong>$10</strong> on price, one word on quality.
            </>,
            <>
              <kbd>Page Up</kbd> and <kbd>Page Down</kbd> take a bigger step on price,
              and <kbd>Home</kbd> and <kbd>End</kbd> go to the two ends. The
              page does not scroll.
            </>,
          ],
          screenReader: [
            <>
              Landing on it typically announces &ldquo;Price limit, slider, $200
              a night&rdquo;. Each key press then typically reads only the new value.
            </>,
            <>
              Quality says &ldquo;Good&rdquo;, not &ldquo;3&rdquo;. Without{" "}
              <code>aria-valuetext</code> you would hear a number with no
              meaning.
            </>,
            <>
              The value printed beside each label is plain text, not a live
              region, so it is not read a second time.
            </>,
          ],
          note: (
            <>
              <strong>With a mouse:</strong> one click on the track moves the
              thumb there. That is the single-pointer alternative{" "}
              <a href="#5-7-dragging" className={demoLink}>
                2.5.7 Dragging Movements
              </a>{" "}
              asks for, and the browser provides it. Touch browsers vary: some move the
              thumb only when you drag it.
            </>
          ),
        },
        {
          id: "div-slider",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>A drag-only <code>&lt;div&gt;</code> slider, broken on purpose.</strong>{" "}
              The thumb listens for <code>mousedown</code> and follows the
              mouse. It runs in a sandboxed frame, and{" "}
              <strong>Reset the broken example</strong> starts it again.
            </>
          ),
          stage: <BrokenSliderStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> skips both sliders and lands on{" "}
              <strong>Show stays</strong>. The filters cannot be changed.
            </>,
            <>
              The slider keys have nothing to act on. <kbd>Page Up</kbd>,{" "}
              <kbd>Home</kbd> and <kbd>End</kbd> would scroll the whole page, so
              this example holds it still to keep your place.
            </>,
          ],
          screenReader: [
            <>
              You hear &ldquo;Price limit&rdquo; and &ldquo;$200 a night&rdquo;
              as plain text. No slider is announced, so there is no reason to
              think the price can change.
            </>,
            <>
              The track and thumb are empty <code>&lt;div&gt;</code>s, so they are
              typically not mentioned. At most you hear &ldquo;clickable&rdquo;, with no
              name and no value.
            </>,
          ],
          note: (
            <>
              <strong>With a mouse:</strong> you can drag the thumb, but a click
              on the track does nothing, so anyone who cannot hold and drag is
              stuck (2.5.7). On a touchscreen it fails completely, because a
              finger drag sends no mouse events.{" "}
              <strong>What an automated scan says:</strong> axe-core reports no
              violations. It has no way to tell that these boxes are meant to be
              sliders.
            </>
          ),
        },
      ]}
    />
  )
}

const PRICE = { min: 50, max: 550, step: 10, start: 200 }
const QUALITY = ["Poor", "Fair", "Good", "Excellent"]
const QUALITY_START = 3

const STAYS = [
  { price: 70, quality: 1 },
  { price: 90, quality: 3 },
  { price: 120, quality: 2 },
  { price: 150, quality: 3 },
  { price: 180, quality: 4 },
  { price: 240, quality: 3 },
  { price: 320, quality: 4 },
  { price: 480, quality: 4 },
]

const priceText = (value: number) => `$${value} a night`
const qualityText = (value: number) => QUALITY[value - 1]

/* ------------------------------------------------------------------------ */
/* Built right: native range inputs, as in sections 2 and 4 of the guide.    */
/* ------------------------------------------------------------------------ */

function NativeRangeStage() {
  const log = useDemoLog()
  const [price, setPrice] = useState(PRICE.start)
  const [quality, setQuality] = useState(QUALITY_START)
  const [result, setResult] = useState("")

  const showStays = () => {
    const count = STAYS.filter((stay) => stay.price <= price && stay.quality >= quality).length
    const message = `${count} of ${STAYS.length} stays match.`
    setResult(message)
    log(`“${message}” is a status message, so it is announced. The slider values did not need one.`)
  }

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Find a stay</p>
      <RangeField
        label="Price limit"
        min={PRICE.min}
        max={PRICE.max}
        step={PRICE.step}
        value={price}
        text={priceText(price)}
        onChange={(value) => {
          setPrice(value)
          setResult("") // The old count no longer matches the sliders.
        }}
      />
      <RangeField
        label="Quality"
        min={1}
        max={QUALITY.length}
        step={1}
        value={quality}
        text={qualityText(quality)}
        onChange={(value) => {
          setQuality(value)
          setResult("")
        }}
      />
      <div className="mt-5 flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          type="button"
          onClick={showStays}
          onFocus={(event) => log(`Focus moved to the ${describeElement(event.target)}.`)}
        >
          Show stays
        </Button>
        <p role="status" className="min-h-5 text-sm font-medium text-slate-900 dark:text-slate-100">
          {result}
        </p>
      </div>
    </ExamplePage>
  )
}

const KEY_NAMES: Record<string, string> = {
  ArrowRight: "Right Arrow",
  ArrowLeft: "Left Arrow",
  ArrowUp: "Up Arrow",
  ArrowDown: "Down Arrow",
  PageUp: "Page Up",
  PageDown: "Page Down",
  Home: "Home",
  End: "End",
}

// A 24px thumb (2.5.8) with edges that reach 3:1 against the track (1.4.11).
// Each engine needs its own selectors, and an unknown one voids the whole rule,
// so the two sets cannot be merged.
const rangeClass = cn(
  "mt-2 block h-8 w-full cursor-pointer appearance-none rounded-md bg-transparent",
  "[--off:#e2e8f0] [--on:#1d4ed8] [--edge:#475569] [--thumb:#ffffff] dark:[--off:#1e293b] dark:[--on:#60a5fa] dark:[--edge:#94a3b8] dark:[--thumb:#0f172a]",
  "[&::-webkit-slider-runnable-track]:box-border [&::-webkit-slider-runnable-track]:h-2.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:border [&::-webkit-slider-runnable-track]:border-solid [&::-webkit-slider-runnable-track]:border-[color:var(--edge)] [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--on)_var(--fill),var(--off)_var(--fill))]",
  "[&::-webkit-slider-thumb]:-mt-2 [&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-[color:var(--on)] [&::-webkit-slider-thumb]:bg-[color:var(--thumb)]",
  "[&::-moz-range-track]:box-border [&::-moz-range-track]:h-2.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:border [&::-moz-range-track]:border-solid [&::-moz-range-track]:border-[color:var(--edge)] [&::-moz-range-track]:bg-[linear-gradient(to_right,var(--on)_var(--fill),var(--off)_var(--fill))]",
  "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-[color:var(--on)] [&::-moz-range-thumb]:bg-[color:var(--thumb)]",
  demoFocus,
)

function RangeField({
  label,
  min,
  max,
  step,
  value,
  text,
  onChange,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  text: string
  onChange: (value: number) => void
}) {
  const log = useDemoLog()
  const id = useId()
  const press = useRef({ x: 0, text: "" })

  // After the browser has moved the thumb and React has updated the words.
  const report = (input: HTMLInputElement, what: (spoken: string) => string) => {
    window.setTimeout(() => log(what(input.getAttribute("aria-valuetext") ?? input.value)), 0)
  }

  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {/* Plain text on purpose. <output> is a live region by default, so it
            would read every value a second time. */}
        <span>{text}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value))}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) {
            report(event.target, (spoken) => `Focus moved to the “${label}” slider. Its value is “${spoken}”.`)
          }
        }}
        onKeyDown={(event) => {
          const key = KEY_NAMES[event.key]
          if (key) report(event.currentTarget, (spoken) => `${key}: “${label}” is now “${spoken}”.`)
        }}
        onPointerDown={(event) => {
          press.current = { x: event.clientX, text }
        }}
        onPointerUp={(event) => {
          const { x, text: before } = press.current
          const how = Math.abs(event.clientX - x) < 4 ? "One click, no drag" : "A drag"
          report(event.currentTarget, (spoken) =>
            spoken === before ? `${how}: “${label}” is still “${spoken}”.` : `${how}: “${label}” went from “${before}” to “${spoken}”.`,
          )
        }}
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={rangeClass}
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the drag-only div slider, inside a sandboxed frame.    */
/* ------------------------------------------------------------------------ */

const brokenField = (name: string, min: number, max: number, step: number, value: number, text: string) => `
  <div class="field" data-name="${name}" data-min="${min}" data-max="${max}" data-step="${step}" data-value="${value}">
    <div class="names"><span class="name">${name}</span><span class="value">${text}</span></div>
    <div class="track"><div class="fill"></div><div class="thumb"></div></div>
  </div>`

const BROKEN_BODY = `
<div class="page">
  <h3>Find a stay</h3>
  ${brokenField("Price limit", PRICE.min, PRICE.max, PRICE.step, PRICE.start, priceText(PRICE.start))}
  ${brokenField("Quality", 1, QUALITY.length, 1, QUALITY_START, qualityText(QUALITY_START))}
  <div class="actions"><button type="button" class="btn primary" id="show">Show stays</button>
    <span class="result" id="result" role="status"></span></div>
</div>
`

const BROKEN_CSS = `
.field { margin-top: 16px; }
.names { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; }
.name { font-weight: 600; }
.track { position: relative; height: 10px; margin: 15px 0 21px; border: 1px solid var(--control); border-radius: 5px;
  background: var(--line); cursor: pointer; }
.fill { width: calc(12px + (100% - 24px) * var(--at)); height: 100%; border-radius: 5px; background: var(--accent); }
.thumb { position: absolute; top: -8px; left: calc((100% - 24px) * var(--at)); width: 24px; height: 24px; border: 4px solid var(--accent);
  border-radius: 50%; background: var(--bg); cursor: grab; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-height: 40px; margin-top: 20px; }
.result { font-size: 14px; font-weight: 500; }
`

const BROKEN_SCRIPT = `
(function () {
  var words = ${JSON.stringify(QUALITY)};
  var stays = ${JSON.stringify(STAYS)};
  var fields = Array.prototype.slice.call(document.querySelectorAll(".field"));
  var dragging = null;
  var dragged = false;

  function textOf(field) { return field.querySelector(".value").textContent; }

  function set(field, value) {
    var d = field.dataset, min = +d.min, max = +d.max, step = +d.step;
    value = Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
    d.value = value;
    field.style.setProperty("--at", (value - min) / (max - min));
    field.querySelector(".value").textContent = d.name === "Quality" ? words[value - 1] : "$" + value + " a night";
  }

  fields.forEach(function (field) {
    var track = field.querySelector(".track");
    set(field, +field.dataset.value);
    field.querySelector(".thumb").addEventListener("mousedown", function (event) {
      event.preventDefault();
      dragging = { field: field, before: textOf(field) };
      dragged = true;
    });
    track.addEventListener("mousedown", function (event) {
      if (event.target.className !== "thumb") dragged = false;
    });
    track.addEventListener("click", function () {
      if (dragged) return; // the click that ends a drag
      demoLog("One click on the track: nothing happened. \\u201c" + field.dataset.name + "\\u201d is still \\u201c" + textOf(field) + "\\u201d. Only dragging the thumb works.");
    });
  });

  document.addEventListener("mousemove", function (event) {
    if (!dragging) return;
    var d = dragging.field.dataset;
    var box = dragging.field.querySelector(".track").getBoundingClientRect();
    set(dragging.field, +d.min + ((event.clientX - box.left - 12) / (box.width - 24)) * (d.max - d.min));
  });

  document.addEventListener("mouseup", function () {
    if (!dragging) return;
    var now = textOf(dragging.field);
    if (now !== dragging.before) {
      document.getElementById("result").textContent = "";
      demoLog("A drag moved \\u201c" + dragging.field.dataset.name + "\\u201d from \\u201c" + dragging.before + "\\u201d to \\u201c" + now + "\\u201d. Nothing is announced.");
    }
    dragging = null;
  });

  document.addEventListener("keydown", function (event) {
    if (!/^(Arrow|Page|Home|End)/.test(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    // Nothing here handles these keys, so most would scroll the whole guide and
    // the reader would lose the demo.
    var scrolls = !/^Arrow(Left|Right)/.test(event.key);
    event.preventDefault();
    var before = fields.map(textOf).join();
    setTimeout(function () {
      if (fields.map(textOf).join() === before) {
        demoLog(event.key.replace(/^(Arrow|Page)(.+)/, function (all, kind, way) { return kind === "Page" ? "Page " + way : way + " Arrow"; })
          + (scrolls ? ": no slider moved. Left alone, it would scroll the page." : ": no slider moved.")
          + " Focus is on the " + demoDescribe(document.activeElement) + ".");
      }
    }, 0);
  });

  var show = document.getElementById("show");
  show.addEventListener("focus", function () {
    demoLog("Focus moved to the " + demoDescribe(document.activeElement) + ". It passed both sliders without stopping.");
  });
  show.addEventListener("click", function () {
    var count = stays.filter(function (stay) {
      return stay.price <= +fields[0].dataset.value && stay.quality >= +fields[1].dataset.value;
    }).length;
    document.getElementById("result").textContent = count + " of " + stays.length + " stays match.";
    demoLog("Show stays used \\u201c" + textOf(fields[0]) + "\\u201d and \\u201c" + textOf(fields[1]) + "\\u201d.");
  });
})();
`

function BrokenSliderStage() {
  return <BrokenExample title="Broken slider example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={280} />
}
