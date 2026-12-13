import "server-only"
import fs from "node:fs"
import path from "node:path"
import { HIDDEN_ROUTE_PREFIXES, PRIVATE_ROUTE_PREFIXES, matchesPrefix } from "@/lib/assistant/config"
import { toolCatalog } from "@/lib/tool-catalog"
import { SEARCH_SECTIONS, type SearchEntry, type SearchIndex, type SearchSection } from "./types"

// Builds the index behind the site search dialog.
//
// The page list is the one the Curb assistant already keeps: lib/assistant/site-index.json,
// written by `npm run assistant:index` from the prerendered HTML, so it holds every indexable
// public page with its real title and description. Only `pages` is used; the 5 MB of page text
// in `chunks` stays on the server. Tools come from lib/tool-catalog.ts, which has cleaner names
// and search keywords than a page <title>. The result is served once, as a static file, by
// app/search-index.json/route.ts.

interface SitePage {
  path: string
  title: string
  description: string
}

const SITE_INDEX_FILE = "lib/assistant/site-index.json"

/**
 * Public pages the assistant index cannot see because they render on request, not at build.
 * Keep the wording in line with each page's own metadata.
 */
const EXTRA_PAGES: (SitePage & { keywords?: string })[] = [
  {
    path: "/pricing",
    title: "Pricing: one-time credit packs",
    description: "One-time credit packs for the self-serve testing tools, with no subscription. Audit services are priced separately.",
    keywords: "tool credits buy cost price plans",
  },
  {
    path: "/contact",
    title: "Contact Accessibility.build",
    description: "Get in touch about an accessibility audit, remediation, training, or a question about a tool.",
    keywords: "email enquiry quote support hire consultant",
  },
]

/** Words people search by that a page's title and description do not contain. */
const EXTRA_KEYWORDS: Record<string, string> = {
  "/": "home homepage",
  "/cases": "court cases litigation lawsuits rulings",
  "/checklists/wcag-2-2": "wcag checklist aa audit checklist",
  "/guides": "how to implementation guides tutorials",
  "/wcag": "success criteria guidelines wcag 2.2 list",
  "/research/accessibility-lawsuits": "lawsuit tracker ada litigation statistics",
  "/desktop": "mac app macos desktop app",
  "/wordpress-plugin": "wordpress plugin wp",
  "/courses": "course training cpacc was certification",
  "/templates": "template workbook kit download",
  "/services": "audit remediation training consulting vpat",
}

function sectionFor(pathname: string): SearchSection {
  const first = pathname.split("/")[1] ?? ""
  if (pathname.endsWith("/privacy")) return "About and policies"
  switch (first) {
    case "tools":
      return "Tools"
    case "guides":
    case "learn":
    case "recipes":
    case "accessible-color-palettes":
      return "Guides and patterns"
    case "wcag":
    case "wcag-3":
      return "WCAG"
    case "checklists":
    case "reference":
    case "glossary":
    case "resources":
      return "Checklists and references"
    case "research":
    case "cases":
    case "compliance":
    case "industries":
      return "Research and law"
    case "blog":
      return "Blog"
    case "services":
      return "Services"
    case "courses":
    case "templates":
    case "desktop":
    case "android":
    case "wordpress-plugin":
    case "pricing":
      return "Products"
    default:
      return "About and policies"
  }
}

/**
 * Whether a page may appear in search. Admin, embeds and everything that shows a visitor's own
 * data stay out, using the assistant's own lists. "/courses" is on the private list because
 * the buyers' area lives under it; the course catalogue and each course's sales page
 * ("/courses" and "/courses/<slug>") are public and stay searchable.
 */
export function isSearchablePath(pathname: string): boolean {
  if (matchesPrefix(pathname, HIDDEN_ROUTE_PREFIXES)) return false
  if (/^\/courses(\/[^/]+)?$/.test(pathname)) return true
  return !matchesPrefix(pathname, PRIVATE_ROUTE_PREFIXES)
}

function readSitePages(): { generatedAt: string; pages: SitePage[] } {
  const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), SITE_INDEX_FILE), "utf8")) as {
    generatedAt?: string
    pages?: SitePage[]
  }
  return { generatedAt: raw.generatedAt ?? "", pages: Array.isArray(raw.pages) ? raw.pages : [] }
}

function cleanTitle(title: string): string {
  return title.replace(/\s*[|\-\u2013\u2014]\s*Accessibility\.build\s*$/i, "").trim()
}

export function buildSearchIndex(): SearchIndex {
  const { generatedAt, pages } = readSitePages()
  const section = (pathname: string) => SEARCH_SECTIONS.indexOf(sectionFor(pathname))
  const byPath = new Map<string, SearchEntry>()

  // A hub is a top-level page with at least two pages beneath it.
  const children = new Map<string, number>()
  for (const page of pages) {
    const parts = page.path.split("/")
    if (parts.length > 2) children.set(`/${parts[1]}`, (children.get(`/${parts[1]}`) ?? 0) + 1)
  }
  const hubs = new Set([...children].filter(([, count]) => count >= 2).map(([hub]) => hub))

  for (const page of [...pages, ...EXTRA_PAGES]) {
    if (!page.path || !page.title || !isSearchablePath(page.path)) continue
    const entry: SearchEntry = {
      p: page.path,
      t: page.path === "/" ? "Accessibility.build home page" : cleanTitle(page.title),
      d: page.description ?? "",
      s: section(page.path),
    }
    const keywords = [EXTRA_KEYWORDS[page.path], "keywords" in page ? page.keywords : undefined].filter(Boolean).join(" ")
    if (keywords) entry.k = keywords
    // Section hubs ("/tools", "/guides", "/blog") are usually what a one-word search wants.
    if (hubs.has(page.path)) entry.b = 3
    // An app's privacy policy repeats the app's name in its title; keep it below the app's page.
    if (/^\/[^/]+\/privacy$/.test(page.path)) entry.b = -12
    byPath.set(page.path, entry)
  }

  // Tools replace their page entry: the catalogue has the plain name, a one-line description and
  // the keywords. Developer utilities are not in the assistant index (their pages are noindexed)
  // but they are real tools, so search finds them.
  for (const tool of toolCatalog) {
    const pathname = `/tools/${tool.slug}`
    byPath.set(pathname, {
      p: pathname,
      t: tool.title,
      d: tool.description,
      s: section(pathname),
      k: [tool.shortTitle, ...tool.keywords, ...tool.features, tool.category].join(" "),
      b: tool.popular ? 2.5 : 1.5,
    })
  }

  const entries = [...byPath.values()].sort((a, b) => a.s - b.s || a.p.localeCompare(b.p))
  return { version: 1, generatedAt, entries }
}
