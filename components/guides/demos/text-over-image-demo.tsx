"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react"
import Link from "next/link"
import { CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { formatRatio, luminance8, ratioFromLuminance, smallestScrim, type Rgb8 } from "@/lib/color/region-contrast"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/text-over-images: the guide's harbour hero with its flat
 * black scrim. The photo is drawn on a canvas, so the contrast below it is
 * measured from the real pixels behind each line of text, at the crop the
 * reader's own window produces.
 *
 * It starts at the guide's 55% scrim, where everything passes. Contrast only
 * fails once the reader lowers it. axe-core never sees the photo, at any setting;
 * the note under the demo says what it reports instead.
 */

/** The canvas in pixels. The scene is painted in units twice this size. */
const SCENE_W = 2100
const SCENE_H = 380
const WHITE: Rgb8 = { r: 255, g: 255, b: 255 }
/** The guide's ceiling: pure white text passes 4.5:1 over any pixel. */
const CEILING = 54

const LINES = [
  { id: "title", name: "Headline", size: "Large text", needs: 3 },
  { id: "body", name: "Line below it", size: "Normal text", needs: 4.5 },
] as const

type Box = { x: number; y: number; width: number; height: number }
/** Where the text sits inside the hero, in CSS pixels. Filled in by the ResizeObserver. */
interface Layout {
  scene: ImageData
  hero: { width: number; height: number }
  title: Box[]
  body: Box[]
}

/** Small seeded generator, so the "photo" is the same on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** A wide harbour: cloud, a gap of plain sky, more cloud, then a dark headland. */
function paintHarbour(ctx: CanvasRenderingContext2D) {
  const random = seeded(41)
  const [width, height, horizon] = [4200, 760, 520]
  ctx.setTransform(SCENE_W / width, 0, 0, SCENE_H / height, 0, 0)

  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, "#2A5684")
  sky.addColorStop(0.6, "#4A7BA8")
  sky.addColorStop(1, "#7BA3C2")
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, horizon)

  const cloud = (cx: number, cy: number, spread: number) => {
    for (let i = 0; i < 60; i++) {
      const x = cx + (random() + random() - 1) * spread
      const y = cy + (random() - 0.6) * spread * 0.26
      const r = spread * (0.08 + random() * 0.14)
      const puff = ctx.createRadialGradient(x, y, 0, x, y, r)
      puff.addColorStop(0, "rgb(250 252 254 / 0.5)")
      puff.addColorStop(0.55, "rgb(244 248 251 / 0.28)")
      puff.addColorStop(1, "rgb(240 244 248 / 0)")
      ctx.fillStyle = puff
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }
  cloud(520, 340, 330)
  cloud(1180, 110, 220)
  cloud(1960, 350, 320)
  cloud(2420, 130, 200)

  const water = ctx.createLinearGradient(0, horizon, 0, height)
  water.addColorStop(0, "#6F9AB8")
  water.addColorStop(0.35, "#3E6E8E")
  water.addColorStop(1, "#173A52")
  ctx.fillStyle = water
  ctx.fillRect(0, horizon, width, height - horizon)
  for (let i = 0; i < 1500; i++) {
    const y = horizon + 14 + random() ** 1.6 * (height - horizon)
    ctx.fillStyle = `rgb(255 255 255 / ${0.06 + random() * 0.22})`
    ctx.fillRect(random() * width, y, 12 + random() * 60, 1 + random() * 2)
  }

  const ridge = (points: [number, number][], color: string) => {
    ctx.beginPath()
    ctx.moveTo(points[0][0], horizon + 8)
    points.slice(0, -1).forEach(([x, y], i) => {
      const [nextX, nextY] = points[i + 1]
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2)
    })
    ctx.lineTo(width, points[points.length - 1][1])
    ctx.lineTo(width, horizon + 8)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  ridge([[2240, 500], [2330, 300], [2480, 190], [2800, 170], [3200, 120], [3650, 150], [4200, 210]], "#38566F")
  ridge([[2270, 510], [2420, 340], [2620, 260], [3000, 270], [3400, 210], [3800, 260], [4200, 300]], "#243E54")
  ridge([[2300, 516], [2520, 450], [2900, 390], [3300, 400], [3700, 360], [4200, 420]], "#152A3A")

  const boat = (x: number, y: number, size: number) => {
    ctx.fillStyle = "#F7F9FB"
    ctx.beginPath()
    ctx.moveTo(x, y - size)
    ctx.quadraticCurveTo(x + size * 0.52, y - size * 0.42, x + size * 0.46, y - size * 0.12)
    ctx.lineTo(x, y - size * 0.12)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = "#22313F"
    ctx.fillRect(x - size * 0.3, y - size * 0.08, size * 0.85, size * 0.12)
  }
  // Kept low, so it is cloud and sky, not a sail, that ends up behind the text.
  boat(300, 670, 110)
  boat(1220, 620, 70)
  boat(1500, 690, 130)
  boat(2160, 640, 90)
  boat(2980, 690, 130)
  boat(3700, 640, 90)
}

/** The colours behind one piece of text: every distinct pixel, their average, and where the lightest one is. */
function sampleBehind(layout: Layout, boxes: Box[], position: number) {
  const { hero, scene } = layout
  // object-fit: cover, with object-position: <position>% 50%.
  const scale = Math.max(hero.width / SCENE_W, hero.height / SCENE_H)
  const left = ((hero.width - SCENE_W * scale) * position) / 100
  const top = (hero.height - SCENE_H * scale) / 2
  const unique = new Set<number>()
  const sum = [0, 0, 0]
  let count = 0
  let lightest = { luminance: -1, x: 0, y: 0 }

  for (const box of boxes) {
    const x0 = Math.max(0, Math.floor((box.x - left) / scale))
    const x1 = Math.min(SCENE_W, Math.ceil((box.x + box.width - left) / scale))
    const y0 = Math.max(0, Math.floor((box.y - top) / scale))
    const y1 = Math.min(SCENE_H, Math.ceil((box.y + box.height - top) / scale))
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const i = (y * SCENE_W + x) * 4
        const [r, g, b] = [scene.data[i], scene.data[i + 1], scene.data[i + 2]]
        sum[0] += r
        sum[1] += g
        sum[2] += b
        count += 1
        const luminance = luminance8(r, g, b)
        if (luminance > lightest.luminance) lightest = { luminance, x: x * scale + left, y: y * scale + top }
        unique.add((r << 16) | (g << 8) | b)
      }
    }
  }
  const average = sum.map((total) => Math.round(total / Math.max(1, count)))
  return { colors: Uint32Array.from(unique), average: (average[0] << 16) | (average[1] << 8) | average[2], lightest }
}

/** White text against one packed colour with the black scrim over it, rounded to 8 bits as a browser does. */
function whiteOnScrimmed(packed: number, opacity: number) {
  const dim = (channel: number) => Math.round(channel * (1 - opacity))
  return ratioFromLuminance(1, luminance8(dim((packed >> 16) & 255), dim((packed >> 8) & 255), dim(packed & 255)))
}

export function TextOverImageDemo() {
  const [scrim, setScrim] = useState(55)
  const [position, setPosition] = useState(12)
  const [layout, setLayout] = useState<Layout | null>(null)
  const [touched, setTouched] = useState(false)
  const heroRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const titleRef = useRef<HTMLParagraphElement>(null)
  const bodyRef = useRef<HTMLParagraphElement>(null)
  const scrimId = useId()
  const positionId = useId()

  const measure = useCallback((scene: ImageData) => {
    const hero = heroRef.current
    if (!hero || !titleRef.current || !bodyRef.current) return
    const origin = hero.getBoundingClientRect()
    // One box per line of text, so a short last line does not count the photo beside it.
    const lineBoxes = (el: HTMLElement): Box[] => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return [...range.getClientRects()].map((r) => ({
        x: r.left - origin.left,
        y: r.top - origin.top,
        width: r.width,
        height: r.height,
      }))
    }
    setLayout({
      scene,
      hero: { width: origin.width, height: origin.height },
      title: lineBoxes(titleRef.current),
      body: lineBoxes(bodyRef.current),
    })
  }, [])

  // Paint once, then measure now and whenever the hero or its text changes size.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d", { willReadFrequently: true })
    const observed = [heroRef.current, titleRef.current, bodyRef.current]
    if (!ctx) return
    paintHarbour(ctx)
    const scene = ctx.getImageData(0, 0, SCENE_W, SCENE_H)
    const observer = new ResizeObserver(() => measure(scene))
    for (const el of observed) if (el) observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  const samples = useMemo(
    () => layout && LINES.map((line) => sampleBehind(layout, layout[line.id], position)),
    [layout, position],
  )
  const smallest = useMemo(
    () =>
      samples &&
      Math.max(...LINES.map((line, i) => (smallestScrim(samples[i].colors, WHITE, line.needs, "black")?.opacity ?? 1) * 100)),
    [samples],
  )

  const opacity = scrim / 100
  const results = LINES.map((line, i) => {
    if (!samples) return { ...line, worst: null, average: null, passes: false }
    let worst = 21
    for (const color of samples[i].colors) worst = Math.min(worst, whiteOnScrimmed(color, opacity))
    return { ...line, worst, average: whiteOnScrimmed(samples[i].average, opacity), passes: worst >= line.needs }
  })
  const spot = samples && samples.reduce((a, b) => (b.lightest.luminance > a.lightest.luminance ? b : a)).lightest
  const needed = smallest === null ? null : Math.round(smallest)

  const spoken = useSettledResult(
    touched && samples
      ? results
          .map((r) => `${r.name}: worst point ${formatRatio(r.worst ?? 1)} to 1, ${r.passes ? "passes" : "fails"}.`)
          .join(" ")
      : "",
  )
  const change = (apply: () => void) => {
    setTouched(true)
    apply()
  }

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Headline, Every Crop of the Photo"
      intro={
        <p>
          This is the harbour hero from the fixes below, with white text and a flat black scrim. Lower the scrim, then
          slide the photo the way a different screen width would. The contrast is measured from the pixels behind each line
          of text, and the ring marks the lightest one.
        </p>
      }
      notice={[
        <>
          Slide the photo at a low scrim and you will find crops where the average passes and the worst point fails. A
          checker given the average colour would have approved that headline.
        </>,
        <>
          The smallest scrim that passes depends on the crop. Text over the dark headland needs far less than text over
          cloud.
        </>,
        <>
          At {CEILING}% the white text passes at every position, because even a pure white pixel darkens enough. That is the
          setting for photos you do not control.
        </>,
        <>
          Make your window narrower, or turn your phone. The text wraps, the crop changes, and the result can change with it.
        </>,
      ]}
      note={
        <>
          <strong>What an automated scan says:</strong> with any scrim on, axe-core 4.11 marks this text as &ldquo;needs
          review&rdquo;. With the scrim at 0% it passes the text at 15.1:1, because it measures the fallback colour and never
          sees the photo. Neither answer tells you about the worst point. To measure your own
          hero, use the{" "}
          <Link href="/tools/text-over-image-contrast-checker" className={demoLink}>
            Text Over Image Contrast Checker
          </Link>
          .
        </>
      }
    >
      <div
        ref={heroRef}
        // The guide's CSS: a fallback colour, the photo at z -2 and the scrim as ::before at z -1.
        className="relative isolate grid min-h-[22rem] items-center overflow-hidden rounded-lg bg-[#1d2733] text-white before:absolute before:inset-0 before:-z-10 before:bg-[rgb(0_0_0/var(--scrim))] before:content-['']"
        style={{ "--scrim": opacity } as CSSProperties}
      >
        <canvas
          ref={canvasRef}
          width={SCENE_W}
          height={SCENE_H}
          aria-hidden="true"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          style={{ objectPosition: `${position}% 50%` }}
        />
        <div className="max-w-xl p-6 sm:p-8">
          <p ref={titleRef} className="text-3xl font-bold leading-tight sm:text-5xl">
            Summer on the harbour
          </p>
          <p ref={bodyRef} className="mt-3 text-base">
            Boat trips every hour from 10am
          </p>
        </div>
        {spot ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_#000,inset_0_0_0_2px_#000]"
            style={{ left: spot.x, top: spot.y }}
          />
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
          <label htmlFor={scrimId} className="flex justify-between gap-3 text-sm font-semibold text-slate-900 dark:text-white">
            Scrim strength
            <span className="tabular-nums">{scrim}%</span>
          </label>
          <input
            id={scrimId}
            type="range"
            min={0}
            max={80}
            value={scrim}
            aria-valuetext={`${scrim}% black`}
            onChange={(event) => change(() => setScrim(Number(event.target.value)))}
            className={cn("mt-1.5 h-8 w-full cursor-pointer accent-blue-700 dark:accent-blue-400", demoFocus)}
          />
          <label
            htmlFor={positionId}
            className="mt-3 flex justify-between gap-3 text-sm font-semibold text-slate-900 dark:text-white"
          >
            Photo position
            <span className="tabular-nums">{position}%</span>
          </label>
          <input
            id={positionId}
            type="range"
            min={0}
            max={100}
            value={position}
            aria-valuetext={`${position}% across the photo`}
            onChange={(event) => change(() => setPosition(Number(event.target.value)))}
            className={cn("mt-1.5 h-8 w-full cursor-pointer accent-blue-700 dark:accent-blue-400", demoFocus)}
          />
          <p className="mt-3 text-sm text-slate-900 dark:text-slate-100">
            Smallest scrim that passes at this crop: <strong className="tabular-nums">{needed ?? "..."}%</strong>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={needed === null}
              onClick={() => change(() => setScrim(needed ?? CEILING))}
              className="h-auto min-h-10 whitespace-normal border-slate-400 dark:border-slate-500"
            >
              Use the smallest
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => change(() => setScrim(CEILING))}
              className="h-auto min-h-10 whitespace-normal border-slate-400 dark:border-slate-500"
            >
              Use {CEILING}%, safe for any photo
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {results.map((r) => {
            const Icon = r.passes ? CheckCircle2 : XCircle
            return (
              <div
                key={r.id}
                className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{r.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {r.size}, needs {r.needs}:1
                </p>
                <dl className="mt-3 text-sm text-slate-800 dark:text-slate-200">
                  <dt>Worst point</dt>
                  <dd className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {r.worst === null ? "..." : `${formatRatio(r.worst)}:1`}
                  </dd>
                  <dt className="mt-2">Average colour</dt>
                  <dd className="text-base font-semibold tabular-nums">
                    {r.average === null ? "..." : `${formatRatio(r.average)}:1`}
                  </dd>
                </dl>
                <p
                  className={cn(
                    "mt-3 flex items-center gap-2 text-sm font-semibold",
                    r.worst === null
                      ? "text-muted-foreground"
                      : r.passes
                        ? "text-green-800 dark:text-green-300"
                        : "text-red-800 dark:text-red-300",
                  )}
                >
                  {r.worst === null ? (
                    "Measuring"
                  ) : (
                    <>
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      {r.passes ? "Passes" : "Fails"}
                    </>
                  )}
                </p>
              </div>
            )
          })}
        </div>
      </div>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </GuideLab>
  )
}
