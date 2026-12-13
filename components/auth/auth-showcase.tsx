import { cn } from "@/lib/utils"

/**
 * The tiles beside the sign-in and sign-up forms: still snapshots of the site's own tools.
 * Purely decorative (the whole panel is aria-hidden and holds nothing focusable) and hidden below lg.
 * Nothing moves: every tile shows its finished state.
 */

// A real contrast pair from the site palette and its WCAG ratio.
const PAIR = { bg: "#1e3a8a", fg: "#bfdbfe", ratio: "7.3:1", level: "AAA" }
const ALT_TEXT = "A refreshable braille display, its pins raised to form a line of braille."
const SCREEN_READER = [
  ["heading, level 1,", "Sign in"],
  ["button,", "Continue with Google"],
  ["edit text,", "Email address, required"],
  ["link,", "Forgot password?"],
] as const
const KEYS = ["Search", "Pricing", "Sign in"]
const FOCUSED = 2

const tile = "relative flex min-h-0 flex-col justify-between overflow-hidden rounded-[22px] p-5"
// No opacity: at 75% the "Keyboard" label was 3.61:1 on the blue tile. At full strength it is 5.16:1 there,
// and every other tile's label is 7.28:1 or better.
const label = "text-[11px] font-semibold uppercase tracking-[0.08em]"

export function AuthShowcase() {
  return (
    <div
      aria-hidden="true"
      className="grid h-full grid-cols-6 grid-rows-6 gap-3 rounded-[28px] border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950"
    >
      {/* Headline */}
      <div className="col-span-4 row-span-2 flex items-start px-3.5 py-4">
        <p className="text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.02] tracking-[-0.045em] text-slate-950 dark:text-white">
          The tools to build for <span className="text-blue-600 dark:text-blue-400">everyone.</span>
        </p>
      </div>

      {/* Keyboard: a visible focus ring on one control */}
      <div className={cn(tile, "col-span-2 row-span-2 bg-blue-600 text-white")}>
        <p className={label}>Keyboard</p>
        <div className="grid gap-2">
          {KEYS.map((k, i) => (
            <div
              key={k}
              className={cn(
                "flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-medium text-slate-950",
                i === FOCUSED ? "bg-white shadow-[0_0_0_3px_#020617,0_0_0_6px_#ffffff]" : "bg-white/80",
              )}
            >
              {k}
            </div>
          ))}
        </div>
        <div className="flex gap-1.5 text-xs font-semibold">
          {["Tab", "⇧", "↵"].map((k) => (
            <span key={k} className="rounded-[7px] border-[1.5px] border-b-[3px] border-white px-2 py-0.5">
              {k}
            </span>
          ))}
        </div>
      </div>

      {/* Contrast checker */}
      <div className={cn(tile, "col-span-3 row-span-4")} style={{ backgroundColor: PAIR.bg, color: PAIR.fg }}>
        <p className={label}>Contrast checker</p>
        <p className="text-[clamp(4.5rem,8vw,8rem)] font-bold leading-none tracking-[-0.05em]">Aa</p>
        <div className="flex items-end justify-between">
          <span className="text-4xl font-semibold tabular-nums tracking-[-0.03em]">{PAIR.ratio}</span>
          <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ backgroundColor: PAIR.fg, color: PAIR.bg }}>
            {PAIR.level}
          </span>
        </div>
      </div>

      {/* Audit score */}
      <div className={cn(tile, "col-span-1 row-span-2 border border-slate-200 bg-white text-slate-950 dark:border-slate-800 dark:bg-slate-900 dark:text-white")}>
        <p className={label}>Audit score</p>
        <div>
          <p className="text-6xl font-bold leading-none tracking-[-0.05em] tabular-nums">98</p>
          <p className="mt-1 text-[13px] text-slate-600 dark:text-slate-400">WCAG 2.2 AA</p>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-full w-[98%] rounded-full bg-slate-950 dark:bg-blue-400" />
        </div>
      </div>

      {/* Alt text: a real photo (CC0, Wikimedia Commons) in the site's blue duotone */}
      <div className={cn(tile, "col-span-2 row-span-2 bg-slate-100 text-slate-950 dark:bg-slate-900 dark:text-white")}>
        <p className={label}>Alt text</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative, fixed-size local asset */}
        <img
          src="/images/auth/braille-display-duotone.webp"
          alt=""
          width={960}
          height={480}
          className="my-3 min-h-0 w-full flex-1 rounded-[14px] object-cover object-top"
        />
        <p className="text-[13px] leading-snug">
          <span className="font-semibold">Generated:</span> {ALT_TEXT}
        </p>
      </div>

      {/* Screen reader transcript */}
      <div className={cn(tile, "col-span-3 row-span-2 bg-slate-950 text-slate-50 dark:border dark:border-slate-800 dark:bg-slate-900")}>
        <p className={label}>Screen reader</p>
        <ol className="grid gap-1.5 font-mono text-[13px]">
          {SCREEN_READER.map(([role, name]) => (
            <li key={name}>
              <span className="text-blue-400">{role}</span> {name}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
