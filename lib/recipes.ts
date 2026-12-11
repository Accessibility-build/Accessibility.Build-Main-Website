/**
 * Accessibility Recipes: small, tested techniques, each with a live demo and an honest list of
 * where it stops working. Every recipe page owns its own layout; this registry only feeds the
 * /recipes index, the site route table and related links.
 */
export interface Recipe {
  slug: string
  title: string
  /** One-line promise shown under the title on the index card. */
  dek: string
  /** Meta description and index card summary. */
  description: string
  /** First publication date, YYYY-MM-DD. */
  publishedAt: string
  /** "Serves": where the technique works. */
  serves: string
  /** "Prep": how much code it takes. */
  prep: string
  /** WCAG 2.2 success criteria the recipe addresses. */
  criteria: { id: string; name: string; level: "A" | "AA" | "AAA" }[]
  /** Two colours for the index card art. */
  art: [string, string]
}

export const recipes: Recipe[] = [
  {
    slug: "two-tone-focus-ring",
    title: "The Two-Tone Focus Ring",
    dek: "One focus style that keeps 3:1 contrast on any solid background.",
    description:
      "A focus indicator built from two contrasting bands, so one of them always stands out. Try to break it on any background, build your own colour pair with the 9:1 rule, copy the CSS, and see the five places it still fails.",
    publishedAt: "2026-10-29",
    serves: "Any solid background",
    prep: "Two CSS declarations",
    criteria: [
      { id: "1.4.11", name: "Non-text Contrast", level: "AA" },
      { id: "2.4.7", name: "Focus Visible", level: "AA" },
      { id: "2.4.13", name: "Focus Appearance", level: "AAA" },
    ],
    art: ["#ffffff", "#000000"],
  },
  {
    slug: "invisible-hit-area",
    title: "The Invisible Hit Area",
    dek: "A 24px target without changing how the button looks.",
    description:
      "Small icon buttons fail WCAG 2.5.8 Target Size. One transparent pseudo-element grows the area that takes the tap while the icon stays the same size. Inspect hit areas, run a tap test, check the spacing exception, and see where the trick backfires.",
    publishedAt: "2026-10-29",
    serves: "Icon buttons, chips and close buttons",
    prep: "One pseudo-element",
    criteria: [
      { id: "2.5.8", name: "Target Size (Minimum)", level: "AA" },
      { id: "2.5.5", name: "Target Size (Enhanced)", level: "AAA" },
    ],
    art: ["#0b2545", "#fcd34d"],
  },
  {
    slug: "text-spacing-survivor",
    title: "The Text-Spacing Survivor",
    dek: "Boxes that grow when readers widen the spacing, instead of clipping.",
    description:
      "Readers who raise line, letter and word spacing break fixed-size boxes: text is clipped or covered, a WCAG 1.4.12 failure. Apply the spacing and watch a px-sized card lose its content, copy the fix, and see where it still falls short.",
    publishedAt: "2026-12-11",
    serves: "Cards, buttons, tabs and badges",
    prep: "A few CSS changes",
    criteria: [{ id: "1.4.12", name: "Text Spacing", level: "AA" }],
    art: ["#f5f0e6", "#9d174d"],
  },
  {
    slug: "status-message-that-arrives",
    title: "The Announcement That Arrives",
    dek: "Status messages screen readers actually hear, once each.",
    description:
      "\"Added to basket\" appears on screen, but screen readers may say nothing, or say it only once. Keep one live region in the page from the start and update it the right way. Try three versions side by side, tame rapid updates, and see where announcements still get lost.",
    publishedAt: "2026-12-11",
    serves: "Baskets, saves, search results and form feedback",
    prep: "One element and a small function",
    criteria: [{ id: "4.1.3", name: "Status Messages", level: "AA" }],
    art: ["#0b1020", "#a3e635"],
  },
]

export const recipeRoute = (slug: string) => `/recipes/${slug}`

export function getRecipe(slug: string): Recipe {
  const recipe = recipes.find((r) => r.slug === slug)
  if (!recipe) throw new Error(`Unknown recipe: ${slug}`)
  return recipe
}
