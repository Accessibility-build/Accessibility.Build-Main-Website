import { formatRatio } from "@/lib/color/contrast-result"
import { ratioOf, USE_LABEL, WHITE, type BrandKit, type PairUse, type Roles } from "@/lib/brand-kit/kit"

function Mode({ r }: { r: Roles }) {
  const name = r.mode === "light" ? "Light mode" : "Dark mode"
  const edge = r.buttonEdge ? `inset 0 0 0 1.5px ${r.buttonEdge}` : undefined
  return (
    <div role="img" aria-label={`Sample of your colors in ${name.toLowerCase()}: text, a link, a form field and a button`} className="rounded-xl border border-slate-300 p-5 dark:border-slate-700" style={{ background: r.page, color: r.text }}>
      <p className="text-sm" style={{ color: r.textMuted }}>{name}</p>
      <p className="mt-1 text-xl font-semibold">Choose your plan</p>
      <p className="mt-1">Change it at any time. <span className="underline underline-offset-2" style={{ color: r.link }}>Compare plans</span></p>
      <div className="mt-4 rounded-lg p-3" style={{ background: r.surface }}>
        <div className="rounded-md px-3 py-2" style={{ background: r.page, color: r.textMuted, border: `1px solid ${r.controlBorder}` }}>name@example.com</div>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <span className="rounded-md px-4 py-2 font-semibold" style={{ background: r.button, color: r.buttonText, boxShadow: edge }}>Save</span>
        <span className="flex h-10 flex-1 items-end gap-1.5">
          {r.charts.map((c, i) => <span key={i} className="flex-1 rounded-t" style={{ background: c, height: `${100 - i * 13}%` }} />)}
        </span>
      </div>
    </div>
  )
}

/** What the kit found in these colors. Free to see; the kit adds the fixes, the codes and the files. */
export function KitPreview({ kit }: { kit: BrandKit }) {
  const weak = kit.safe.filter((s) => !s.onLight.onPage).map((s) => s.color)
  const uses: PairUse[] = ["text", "large", "decoration"]
  return (
    <div>
      <dl className="grid grid-cols-3 gap-4">
        {uses.map((use) => (
          <div key={use} className="flex flex-col-reverse justify-end border-t-2 border-slate-900 pt-2 dark:border-white">
            <dt className="text-sm text-slate-700 dark:text-slate-300">{USE_LABEL[use]}</dt>
            <dd className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">{kit.counts[use]}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-slate-800 dark:text-slate-200">
        {weak.length
          ? <>Too light for text on white: {weak.map((c) => `${c.name} (${formatRatio(ratioOf(c.hex, WHITE))}:1)`).join(", ")}. Text needs 4.5:1. The kit gives you the closest shade that passes.</>
          : "All of your colors work as text on white."}
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Mode r={kit.light} />
        <Mode r={kit.dark} />
      </div>
    </div>
  )
}
