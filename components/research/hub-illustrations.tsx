// Decorative drawings for the /research hub. Each is drawn in code so it stays
// sharp and follows the theme. They carry no data of their own, except the
// benchmark grid (10 of 30 found by all four tools) and the Fortune 100 grid
// (18 of 100 homepages clean on the scan and every manual check).

const hidden = { "aria-hidden": true, focusable: false } as const

export function HubHeroIllustration({ className }: { className?: string }) {
  const bars = [46, 92, 68, 138, 104, 176, 124, 210, 158]
  return (
    <svg viewBox="0 0 420 300" fill="none" className={className} {...hidden}>
      <g className="stroke-border" strokeWidth="1">
        {[20, 80, 140, 200, 260].map((y) => (
          <line key={y} x1="0" x2="420" y1={y} y2={y} />
        ))}
      </g>
      {bars.map((height, index) => {
        const x = 18 + index * 44
        const highlighted = index === 7
        return (
          <rect
            key={x}
            x={x}
            y={260 - height}
            width="30"
            height={height}
            className={highlighted ? "fill-primary" : "fill-muted-foreground/25"}
          />
        )
      })}
      <g className="stroke-foreground" strokeWidth="2.5">
        <path d="M312 42V30h12" />
        <path d="M356 30h12v12" />
        <path d="M368 262v12h-12" />
        <path d="M324 274h-12v-12" />
      </g>
      <rect x="0" y="288" width="12" height="12" className="fill-a11y-teal" />
      <line x1="24" x2="420" y1="294" y2="294" className="stroke-foreground" strokeWidth="2" />
    </svg>
  )
}

/** An accessibility tree in which some controls have no name. */
export function AgentTreeIllustration({ className }: { className?: string }) {
  const leaves = [
    { y: 26, named: true },
    { y: 62, named: false },
    { y: 98, named: true },
    { y: 134, named: false },
  ]
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      <rect x="20" y="66" width="72" height="28" className="fill-primary" />
      {leaves.map(({ y, named }) => (
        <g key={y}>
          <path d={`M92 80H130V${y}H160`} className="stroke-muted-foreground" strokeWidth="1.5" />
          <rect
            x="160"
            y={y - 12}
            width="140"
            height="24"
            className={named ? "fill-muted-foreground/25" : "stroke-foreground"}
            strokeWidth="1.5"
            strokeDasharray={named ? undefined : "5 4"}
          />
          {named ? <rect x="172" y={y - 3} width="74" height="6" className="fill-foreground" /> : null}
        </g>
      ))}
    </svg>
  )
}

/** A statement with some required elements present and some missing. */
export function StatementIllustration({ className }: { className?: string }) {
  const rows = [
    { y: 34, present: true, width: 150 },
    { y: 66, present: true, width: 122 },
    { y: 98, present: false, width: 140 },
    { y: 130, present: true, width: 96 },
  ]
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      <rect x="60" y="10" width="200" height="146" className="stroke-foreground" strokeWidth="1.5" />
      {rows.map(({ y, present, width }) => (
        <g key={y}>
          {present ? (
            <>
              <rect x="76" y={y - 8} width="16" height="16" className="fill-primary" />
              <path d={`M80 ${y}l3 3 5-6`} className="stroke-primary-foreground" strokeWidth="1.5" />
              <rect x="102" y={y - 3} width={width} height="6" className="fill-muted-foreground/40" />
            </>
          ) : (
            <>
              <rect x="76" y={y - 8} width="16" height="16" className="stroke-foreground" strokeWidth="1.5" strokeDasharray="3 3" />
              <rect x="102" y={y - 3} width={width} height="6" className="stroke-muted-foreground" strokeDasharray="4 4" />
            </>
          )}
        </g>
      ))}
    </svg>
  )
}

/** Thirty seeded defects, ten of them found by all four tools. */
export function BenchmarkGridIllustration({ className }: { className?: string }) {
  const cells = Array.from({ length: 30 }, (_, index) => index)
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      {cells.map((index) => {
        const x = 30 + (index % 10) * 27
        const y = 22 + Math.floor(index / 10) * 42
        return (
          <rect
            key={index}
            x={x}
            y={y}
            width="21"
            height="32"
            className={index < 10 ? "fill-primary" : "stroke-muted-foreground"}
            strokeWidth="1.5"
          />
        )
      })}
    </svg>
  )
}

/** One hundred Fortune 100 homepages, eighteen of them clean on the scan and every manual check. */
export function HundredGridIllustration({ className }: { className?: string }) {
  const cells = Array.from({ length: 100 }, (_, index) => index)
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      {cells.map((index) => {
        const x = 30 + (index % 20) * 13.5
        const y = 18 + Math.floor(index / 20) * 26
        return (
          <rect
            key={index}
            x={x}
            y={y}
            width="10"
            height="20"
            className={index < 18 ? "fill-primary" : "stroke-muted-foreground"}
            strokeWidth="1.2"
          />
        )
      })}
    </svg>
  )
}

/** Ten government documents, two of them passing every basic check. */
export function DocumentRowIllustration({ className }: { className?: string }) {
  const docs = Array.from({ length: 10 }, (_, index) => index)
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      {docs.map((index) => {
        const x = 22 + (index % 5) * 58
        const y = 14 + Math.floor(index / 5) * 70
        const pass = index < 2
        const page = `M${x} ${y}h30l12 12v46h-42z`
        return (
          <g key={index}>
            <path d={page} className={pass ? "fill-primary stroke-primary" : "stroke-muted-foreground"} strokeWidth="1.5" strokeLinejoin="round" />
            <path d={`M${x + 30} ${y}v12h12`} className={pass ? "stroke-primary-foreground" : "stroke-muted-foreground"} strokeWidth="1.5" />
            {[24, 33, 42, 51].map((dy) => (
              <rect key={dy} x={x + 7} y={y + dy} width={dy === 51 ? 16 : 28} height="3" className={pass ? "fill-primary-foreground/70" : "fill-muted-foreground/40"} />
            ))}
          </g>
        )
      })}
    </svg>
  )
}

/** Six differently shaped gauges: national reports that each measure accessibility their own way. */
export function MixedGaugesIllustration({ className }: { className?: string }) {
  const kinds = ["bar", "ring", "dots", "bar", "steps", "ring"] as const
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      {kinds.map((kind, index) => {
        const x = 18 + index * 49
        const y = 30
        return (
          <g key={index}>
            <rect x={x} y={y} width="40" height="100" rx="6" className="stroke-muted-foreground" strokeWidth="1.2" />
            {kind === "bar" ? <rect x={x + 12} y={y + 30 + index * 6} width="16" height={60 - index * 6} className="fill-primary" /> : null}
            {kind === "ring" ? (
              <>
                <circle cx={x + 20} cy={y + 50} r="13" className="stroke-muted-foreground/50" strokeWidth="5" />
                <path d={`M${x + 20} ${y + 37}a13 13 0 0 1 ${index === 1 ? 13 : 9} ${index === 1 ? 13 : 4}`} className="stroke-primary" strokeWidth="5" />
              </>
            ) : null}
            {kind === "dots"
              ? [0, 1, 2, 3, 4, 5].map((d) => (
                  <circle key={d} cx={x + 13 + (d % 2) * 14} cy={y + 24 + Math.floor(d / 2) * 24} r="5" className={d < 2 ? "fill-primary" : "stroke-muted-foreground"} strokeWidth="1.2" />
                ))
              : null}
            {kind === "steps" ? [0, 1, 2].map((d) => <rect key={d} x={x + 7 + d * 9} y={y + 70 - d * 18} width="8" height={18 + d * 18} className={d === 0 ? "fill-primary" : "stroke-muted-foreground"} strokeWidth="1.2" />) : null}
          </g>
        )
      })}
    </svg>
  )
}

/** A price line over a row of pages, some checked: regulated financial sites tested. */
export function MarketLineIllustration({ className }: { className?: string }) {
  const pts = [10, 26, 18, 34, 30, 46, 40, 58, 52, 66]
  const path = pts.map((v, i) => `${i === 0 ? "M" : "L"}${24 + i * 30} ${100 - v}`).join(" ")
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      <path d="M20 110h284" className="stroke-muted-foreground/60" strokeWidth="1.2" />
      <path d={path} className="stroke-primary" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={26 + i * 36} y="122" width="26" height="18" rx="3" className={i < 2 ? "fill-primary" : "stroke-muted-foreground"} strokeWidth="1.2" />
      ))}
    </svg>
  )
}

/** Shop tiles with a focus ring hidden behind a sticky bar: WCAG 2.2 checks on retail sites. */
export function ShopFocusIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 160" fill="none" className={className} {...hidden}>
      <rect x="24" y="16" width="272" height="128" rx="8" className="stroke-muted-foreground" strokeWidth="1.2" />
      <rect x="24" y="16" width="272" height="22" rx="8" className="fill-muted-foreground/30" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={40 + i * 64} y="50" width="48" height="44" rx="4" className="stroke-muted-foreground" strokeWidth="1.2" />
          <rect x={40 + i * 64} y="100" width={i === 1 ? 30 : 40} height="5" className="fill-muted-foreground/40" />
        </g>
      ))}
      <rect x="100" y="46" width="56" height="52" rx="6" className="stroke-primary" strokeWidth="2.5" strokeDasharray="5 3" />
      <rect x="24" y="118" width="272" height="26" rx="0" className="fill-primary" />
    </svg>
  )
}
