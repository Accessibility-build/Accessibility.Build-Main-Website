/** Width of the drawing's own coordinate system and the smallest text in it, both in its units. */
export function drawingScale(svg: string) {
  const width = Number(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)/.exec(svg)?.[1] ?? 0)
  const sizes = [...svg.matchAll(/font-size\s*[=:]\s*["']?\s*([\d.]+)/g)].map((m) => Number(m[1])).filter((n) => n > 0)
  return { width, smallest: sizes.length ? Math.min(...sizes) : null }
}
