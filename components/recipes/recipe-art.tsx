import type { Recipe } from "@/lib/recipes"

/** Decorative card art for each recipe, shared by the /recipes index and the home page section. */
export function RecipeArt({ recipe, className = "" }: { recipe: Recipe; className?: string }) {
  if (recipe.slug === "invisible-hit-area") {
    return (
      <div
        aria-hidden="true"
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={{
          backgroundColor: "#0b2545",
          backgroundImage:
            "linear-gradient(rgb(255 255 255 / 0.08) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.08) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      >
        {/* A 16px icon inside its dashed 24px hit area, with dimension ticks. */}
        <span className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-dashed border-amber-300">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl font-black leading-none text-[#0b2545]">
            ×
          </span>
        </span>
        <span className="absolute bottom-3 right-4 font-mono text-xs font-semibold text-amber-200">16 → 24px</span>
      </div>
    )
  }
  if (recipe.slug === "text-spacing-survivor") {
    return (
      <div aria-hidden="true" className={`flex flex-col items-center justify-center gap-1 ${className}`} style={{ backgroundColor: "#f5f0e6" }}>
        {/* The same word set tight, then with WCAG text spacing, and its proof mark. */}
        <span className="text-2xl font-black text-stone-900">spacing</span>
        <span className="text-2xl font-black tracking-[0.12em] text-[#9d174d]">spacing</span>
        <span className="mt-1 font-mono text-xs font-semibold text-stone-700">0.12em · 0.16em · 1.5 · 2em</span>
      </div>
    )
  }
  if (recipe.slug === "status-message-that-arrives") {
    const bars = [14, 26, 40, 20, 48, 30, 58, 24, 42, 16, 50, 28, 36, 18]
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center gap-1.5 ${className}`} style={{ backgroundColor: "#0b1020" }}>
        {/* A signal waveform: the message arriving. */}
        {bars.map((h, i) => (
          <span key={i} className="block w-1.5 rounded-full bg-lime-300" style={{ height: h, opacity: i < 6 ? 0.4 : 1 }} />
        ))}
        <span className="absolute bottom-3 right-4 font-mono text-xs font-semibold text-lime-300">role=&quot;status&quot;</span>
      </div>
    )
  }
  // Default: the two-tone focus ring across a white and black split.
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center ${className}`}
      style={{ background: `linear-gradient(105deg, ${recipe.art[0]} 0 50%, ${recipe.art[1]} 50% 100%)` }}
    >
      <span className="rounded-full bg-[#767676] px-6 py-3 font-bold text-white outline outline-2 outline-white [box-shadow:0_0_0_4px_#000]">
        Focus
      </span>
    </div>
  )
}
