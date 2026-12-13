import { buildSearchIndex } from "@/lib/search/build-index"

// The index behind the site search dialog (components/search/search-dialog.tsx): one entry per
// public page, built from lib/assistant/site-index.json and lib/tool-catalog.ts.
//
// Prerendered at build, so nothing runs per request and the page list never enters a JavaScript
// bundle. The dialog fetches it the first time search is opened. It changes only with a deploy,
// after `npm run build && npm run assistant:index` refreshes the page list.
export const dynamic = "force-static"

export function GET() {
  return Response.json(buildSearchIndex(), {
    headers: {
      // Browsers may reuse it for an hour and then revalidate; the CDN keeps it for a day.
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      // A data file, not a page: keep it out of search results.
      "X-Robots-Tag": "noindex",
    },
  })
}
