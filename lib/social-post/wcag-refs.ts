import { getCriterion, isWcagPageBuilt, wcagPath } from "@/lib/wcag-pages"

// The WCAG success criteria the checker's findings cite, with their titles and levels read from
// lib/wcag-data.ts (through lib/wcag-pages.ts) so a title is never typed by hand.
//
// The page calls this on the server and passes the result to the browser component as a prop.
// Importing it in the component instead would put the whole criteria table in the page's script.

export interface WcagRef {
  number: string
  title: string
  level: "A" | "AA" | "AAA"
  /** The site's page for the criterion, or null if it has none. */
  href: string | null
}

/** Every criterion number a rule in lib/social-post/analyse.ts can cite. */
export const MEDIA_CRITERIA = ["1.1.1", "1.2.2", "1.2.3", "1.2.5", "1.3.2", "1.4.5", "2.2.2", "2.3.1", "3.1.5"] as const

export function wcagRefs(): Record<string, WcagRef> {
  const refs: Record<string, WcagRef> = {}
  for (const number of MEDIA_CRITERIA) {
    const criterion = getCriterion(number)
    if (!criterion) continue
    refs[number] = {
      number,
      title: criterion.title,
      level: criterion.level,
      href: isWcagPageBuilt(number) ? wcagPath(number) : null,
    }
  }
  return refs
}
