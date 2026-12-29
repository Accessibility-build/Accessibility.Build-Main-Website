# AGENTS.md — Accessibility.build

> AI coding assistant guide for the Accessibility.build project.

## Project Overview

**Accessibility.build** is a web accessibility platform that provides AI-powered auditing tools, WCAG 2.2/3.0 documentation, educational resources, and compliance reporting. The production site serves developers, designers, and organizations working toward WCAG compliance.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | **Next.js 16.2** (App Router, Turbopack) |
| Language | **TypeScript 5** (strict mode) |
| UI | **React 19**, **Tailwind CSS 3.4**, **shadcn/ui**, **Radix UI** |
| Animation | **Framer Motion 11** |
| Database | **PostgreSQL** via **Drizzle ORM** |
| Auth | **Clerk** (`@clerk/nextjs`) |
| Payments | **Dodo Payments** (merchant of record; Stripe and Razorpay code kept for past orders only) |
| AI | **OpenAI** (GPT-4 Vision), **Anthropic Claude**, **OpenRouter** |
| CMS | **Sanity** (blog content) |
| A11y Testing | **Axe-core** + **Puppeteer** |
| Email | **Resend**, **Formspree** |
| Analytics | **Vercel Analytics**, **Vercel Speed Insights** |
| Hosting | **Vercel** |

## Project Structure

```
app/                          # Next.js App Router pages & API routes
  api/                        # 34+ API route handlers
  tools/                      # 20 accessibility tools (alt-text, contrast, audit, etc.)
  wcag/                       # WCAG 2.2 guideline pages (23+ criteria)
  wcag-3/                     # WCAG 3.0 documentation
  learn/                      # Educational content (tables, carousels, modals, etc.)
  guides/                     # Implementation guides
  research/                   # Lawsuit tracker, state of accessibility
  blog/                       # Blog (Sanity CMS powered)
  admin/                      # Admin dashboard (protected)
  dashboard/                  # User dashboard (protected)
  billing/                    # Pricing, credits, payment return page
  courses/                    # Paid online courses (sales page + /learn buyers' area)
  account/downloads/          # Purchased template downloads
  sign-in/, sign-up/          # Clerk auth pages
  layout.tsx                  # Root layout (ClerkProvider, ThemeProvider, fonts)

components/                   # 200+ React components
  ui/                         # 50 shadcn/ui primitives (DO NOT modify directly)
  tools/                      # Tool-specific components
  admin/                      # Admin UI
  billing/                    # Payment UI
  blog/                       # Blog components
  header.tsx                  # Main navigation
  footer.tsx                  # Site footer

lib/                          # Shared utilities & business logic
  db/schema.ts                # Drizzle ORM database schema (100+ tables)
  db/index.ts                 # Database connection with retry logic
  utils.ts                    # cn(), formatDate(), createMetadata()
  credits.ts                  # Credit deduction logic
  billing/                    # Payment processing (Stripe, Razorpay)
  email/                      # Email templates
  error-logger.ts             # Structured error logging
  wcag-data.ts                # WCAG guideline data
  url-audit/                  # URL auditor engine: axe-core + keyboard pass, reflow, text spacing, motion, DOM checks
  alt-text-*.ts               # Alt text generation utilities
  clerk-auth*.ts              # Clerk auth helpers

hooks/                        # Custom React hooks
  use-credits.ts              # Credit balance hook
  use-trial-status.ts         # Trial/subscription status
  use-toast.ts                # Toast notifications
  use-media-query.ts          # Responsive breakpoints

types/                        # TypeScript type definitions
scripts/                      # Utility scripts (a11y smoke tests, sitemap gen, etc.)
drizzle/                      # Database migrations
public/                       # Static assets (images, favicon, ads.txt)
_disabled/                    # Shelved features — DO NOT import from this directory
```

## Commands

```bash
npm run dev              # Start dev server (Turbopack, port 3000)
npm run build            # Production build
npm run start            # Start production server
npm run lint             # ESLint
npm run type-check       # TypeScript check (tsc --noEmit)
npm run db:migrate       # Run Drizzle database migrations
npm run a11y:smoke       # Accessibility smoke tests
npm run assistant:index  # Rebuild the Curb assistant's search index (after npm run build)
npm run test:e2e:clerk   # Playwright E2E tests for auth
npm run test:clerk       # Full Clerk test suite (API + webhooks + E2E)
npm run test:courses     # Course state, recovery, activities, and authenticated API tests
npm run test:exam-browser # A full CPACC and WAS exam in real Chrome, by keyboard (needs the display fixture server)
npm run test:free-practice-browser # The free practice tests in real Chrome, by keyboard, with axe
npm run test:courses-db  # Course reminder job and exam attempts against a throwaway local PostgreSQL only
npm run test:brand-kit   # Brand Color Kit: color rules, then the guide's layout and axe in real Chrome for eight brands
npm run test:brand-kit-page # Its sales page in real Chrome (BASE_URL=http://localhost:3000, needs a local server)
npm run test:fit         # Every course lesson at eight widths, with large text and wide spacing (needs the display fixture server; one course at a time, DISPLAY_COURSE=<slug>, run all three)
npm run test:unit        # Pure-logic tests: tools (colour maths, statement generator, credits, trial, AI and URL tool helpers), email, payment verification
```

## Architecture Patterns

### Server vs Client Components
- **Default to Server Components.** Only add `"use client"` when the component needs browser APIs, event handlers, hooks, or state.
- **Tool pages** follow a split pattern:
  - `app/tools/{tool}/page.tsx` — Server Component with metadata export
  - `app/tools/{tool}/client-page.tsx` or inline `"use client"` component — Interactive UI
- WCAG pages follow the same pattern where interactivity is needed.

### API Routes
All API routes use the App Router convention in `app/api/*/route.ts`:
```typescript
import { NextRequest, NextResponse } from "next/server"
import { currentUser } from "@clerk/nextjs/server"

export async function POST(request: NextRequest) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  // ... deduct credits, call AI, return response
}
```

### Styling
- **Tailwind CSS** for all styling. Use utility classes directly.
- **`cn()`** from `@/lib/utils` for conditional class merging:
  ```typescript
  import { cn } from "@/lib/utils"
  <div className={cn("base-classes", isActive && "active-classes")} />
  ```
- **shadcn/ui** components live in `components/ui/` — extend via composition, not modification.
- **Dark mode** via `next-themes` (class-based). Use `dark:` Tailwind variants.

### Database
- **Drizzle ORM** with PostgreSQL. Schema in `lib/db/schema.ts`.
- Import the `db` instance from `@/lib/db`:
  ```typescript
  import { db } from "@/lib/db"
  import { users, credits } from "@/lib/db/schema"
  ```
- Migrations via `drizzle-kit`: `npm run db:migrate`

### Metadata & SEO
- Every page must export metadata. Use the `createMetadata()` helper from `@/lib/utils`:
  ```typescript
  import { createMetadata } from "@/lib/utils"
  export const metadata = createMetadata({
    title: "Page Title | Accessibility.build",
    description: "...",
    keywords: ["accessibility", "WCAG"],
  })
  ```
- Include OpenGraph and Twitter card data for all public pages.
- Use JSON-LD structured data where appropriate.

### Path Alias
```
@/* → project root (e.g., @/lib/utils, @/components/ui/button)
```

## Authentication (Clerk)

- **Server-side:** `currentUser()` or `auth()` from `@clerk/nextjs/server`
- **Client-side:** `useUser()`, `useAuth()` from `@clerk/nextjs`
- **No middleware.ts** — auth checks are done in individual routes and pages
- Sign-in/sign-up pages at `/sign-in` and `/sign-up` (Clerk hosted components)
- Webhooks at `/api/webhooks/clerk/route.ts`
- **Account UI:** `/dashboard` uses compact account navigation; `/sign-in` and `/sign-up` (including Clerk verification/recovery steps) use a dedicated auth shell. Keep marketing navigation, the global footer, assistant, consent banner and document-viewer overlays out of these routes. Preserve stored consent choices, Clerk's step-specific headings, and safe return destinations through sign-in, sign-up and onboarding. Run `npm run test:account` and `npm run test:courses` after changing shared route/layout behavior. **Personalised dashboard:** `/dashboard` chooses its starting action, six tools, three guides and, only for people who chose "Evaluate professional accessibility support", one priced service from the onboarding answers in `users.metadata` (`lib/dashboard/personalise.ts`; tool names, guide titles and prices are read from their catalogs). People without answers see the general page and a link to the two questions. "Change your answers" opens `/onboarding?edit=1`, which keeps the saved answers and does not repeat the lead notification. `test:account` checks every role and goal combination against the catalogs.

## Billing & Credits

- **Payment provider: Dodo Payments** (merchant of record, so it handles sales tax and VAT). `BILLING_PROVIDER` defaults to `dodo`; the Stripe and Razorpay code stays only for historical orders and refunds.
- **One key format for everything sold** (`lib/billing/sellables.ts`), stored in `billing_orders.catalog_key` and as each Dodo product's `metadata.sku`: credit packs (`starter_50`...), course licences (`course:<slug>:<individual|team>`), templates (`template:<slug>:<licence>`).
- **Checkout:** credit packs via `/api/billing/checkout-session`, courses and templates via `/api/checkout`; both create a pending order and a Dodo hosted checkout session (`lib/billing/dodo-service.ts`). Buyers return to `/billing/return`, which waits for the webhook.
- **Guest checkout:** courses and templates can be bought without an account; credit packs require sign-in. Guest orders have `user_id = NULL`, with status access restricted by an HttpOnly cookie whose digest is stored in order metadata. The signed payment webhook supplies the buyer email. Courses and templates are held by that email until Clerk verifies it on sign-in; never claim a purchase from an unverified email. Migration `0020_guest_product_checkout.sql` permits only Dodo digital products to have no user. Run `npm run billing:test-guest` for the full flow against temporary tables (no payments or emails).
- **Brand Color Kit** (`/brand-color-kit`, $29, one brand; owner's request, 29 December 2026): a product made for each buyer from their colors, so it has no stored files. It sells as a template (`template:brand-color-kit:one-brand`), which gives it guest checkout, the entitlement, refunds and the receipt. The colors are typed before paying, checked by `parseKitInput`, and kept in the order's `metadata.brandKit` (never sent to Dodo); `/account/brand-kit` lets the owner of the kit change them and `POST /api/brand-kit/[id]` saves them, makes the files with `launchBrowser()` and returns one zip. The engine is `lib/brand-kit/`: `kit.ts` (pairs, safe text versions, light and dark roles, chart colors), `guide.ts` and `pdf.ts` (the PDF), `pdf-ua.ts` (what Chrome leaves out of PDF/UA-1; check changes with veraPDF `--flavour ua1`), `figma.ts` (one variables file per mode), `slides.ts` (.pptx written by hand). Ratios are cut, never rounded up; brand colors are never changed, only given a text version beside them; and nothing may promise compliance. The palette tools' own exports stay free. **Refunds** (owner's decision, 29 December 2026): in full within 14 days if the files do not work as described (`BRAND_KIT_REFUND_DAYS` in `lib/brand-kit/product.ts`, read by `app/refund/page.tsx` section 2.3 and the sales page). After a change to the guide, run `scripts/brand-kit/sample.mts <folder>` and replace `public/downloads/brand-color-kit-sample.pdf` and the three pages in `public/images/brand-color-kit/`. Tests: `test:brand-kit`, `test:brand-kit-page` (needs a local server), and the purchase itself in `billing:test-guest`.
- **Fulfilment happens only in the webhook** `/api/webhooks/dodo` (signature checked, deduped on `webhook-id` in `dodo_webhook_events`): credits are added, a course licence is granted, or a template entitlement is created. Refunds and lost disputes reverse them, matched by the stored Dodo `payment_id`.
- **Setup:** Admin → Billing has a Dodo panel that registers the webhook endpoint (and shows its signing secret) and creates or updates the Dodo products. Run it in test mode, then again with live keys.
- **Courses** live under `/courses/<slug>` (sales page) and `/courses/<slug>/learn` (buyers' area, gated by `lib/courses/access.ts`). Course text and questions are in `course_content`, loaded from the owner's private folder with `scripts/courses/seed-course.mjs`; never commit course content. Template files are in `product_files` (`scripts/billing/load-product-files.mjs`) and download from `/account/downloads`.
- **Course release status:** CPACC and WAS were released on 29 December 2026 at the owner's request. Keep `inDevelopment: true` for Accessible Design in `lib/products.ts`, including its badge and development notices, until the owner explicitly asks to release it. Course improvements or deployments do not authorize removing this status. **Early price of Accessible Design (owner's decision, 29 December 2026):** $79 and $399 while it is in development, $149 and $749 at release. The site states this (`releasePrice` and `earlyPriceNote` in `lib/products.ts`), so it is a promise: when the owner releases the course, set `price` to the release price, delete `releasePrice`, and press the Dodo product update in Admin → Billing in the same release. `scripts/billing/test-product-prices.mts` fails if a released course still has an early price. Never show the release price crossed out or put a date on it that the owner has not set.
- **Course workspace:** `/courses/<slug>/learn` and its descendants use an edge-to-edge course layout with course-only navigation. Keep the website header/footer, global assistant, consent banner and toast overlays out of this workspace; consent choices must remain unchanged. `SiteOnly` unmounts site overlays. Course entry uses a fresh document so the public document-viewer script's persistent observers and dialogs cannot carry into private lessons. Keep public course sales pages and their development badges in the normal website layout. **Display settings** (header button in every course page): text size, text spacing, contrast and color theme (`components/courses/display-settings.tsx`, `lib/courses/display-preferences.ts`, `components/courses/course-display.css`). Saved per browser, applied before paint by the inline script in `app/layout.tsx` (course learning paths only), and every CSS rule is scoped to `[data-course-workspace]` so nothing reaches public pages. Fast checks run in `test:courses`; the real-Chrome check of every lesson needs `COURSE_DISPLAY_FIXTURE=1 npx next dev -p 3200` then `DISPLAY_BASE_URL=http://localhost:3200 npm run test:display` (the `display-fixture` route is a 404 unless that variable is set and never runs on Vercel).
- **Course learning:** practice saves use revision checks and idempotent request IDs; study notes, activities, bookmarks and inline checks merge atomically. Keep `progress-contract.ts`, `progress-model.ts` and both save controllers aligned. Never revert to replacing progress without a revision. Detailed attempt snapshots are immutable in `course_attempts` (migration `0021_course_attempts.sql`); all attempt/search/tutor routes require course access. Ordinary quizzes and lesson checks use drills, reserving mocks. Flashcard IDs and original `legacyIndex` mappings must survive reordered editions; new cards must not receive old positions. Authored cases/labs remain in private course JSON; only generic activity code and aggregate manifests belong in Git. Validate private course files with `seed-course.mjs --dry-run`, regenerate `lib/courses/manifests/*.json` using `--manifest=<path>`, and seed compatible content with the application release. The lesson study coach receives selected lesson excerpts only and is blocked during an active mock; the general site assistant is hidden from the buyers' area.
- **Exam preparation (CPACC and WAS, 29 December 2026):** a full practice exam is sat under **exam conditions** (the clock does not stop, questions do not name their topic, the course menu is hidden, and a review screen comes before the end) or as **open practice**. The two mock exams stay reserved; the mixed exam draws a new paper from the drills (`drawMixedPaper` in `lib/courses/exam-simulation.ts`, pure and tested), weighted by domain and section. The bands (80% and 65%) are ours and the screens say so: IAAP publishes no percentage, so never predict a pass. **Free practice tests** at `/courses/<slug>/practice-test` use questions of their own in `lib/courses/free-tests/` (public, written for the site); `test-free-practice.mjs` fails if one comes too close to a paid question, so never copy between the two. **IAAP facts** (fees, 2027 sessions, format, renewal) live once in `lib/data/iaap-exams.ts` with the date they were read; the five guides under `/guides/` (`cpacc-certification`, `was-certification`, `cpacc-vs-was`, `cpacc-study-guide`, `was-study-guide`) and both test pages read them through `components/guides/iaap/exam-parts.tsx`. Read every source again before changing that date; the session table needs new dates each year. Where IAAP's own pages disagree, the guides say so. Every page states that we are independent of IAAP, no question may be recalled from or modelled on a real exam, and IAAP's outline and Body of Knowledge are linked, never pasted. A link to a page of a Body of Knowledge uses the PDF's own page number, not the printed one (`pageOffset` in `upgrade-course.mjs`: 9 for CPACC, 8 for WAS).
- **Skills courses and certificates:** `kind: "skills"` in `lib/courses/config.ts` (currently `accessible-design`) means a learning course: no practice area, flashcards or mock exams (the practice route redirects), a few inline "check your understanding" questions per lesson, and a completion certificate. Lessons can use `figure`, `compare` (avoid/prefer) and `widget` blocks; widgets live in `components/courses/widgets/` and SVG is validated by `safeSvg` in `scripts/courses/course-content.mjs`. A certificate is earned when every lesson is read and every activity is completed in its current version (`lib/courses/certificate-rules.ts`, re-checked server-side in `/api/courses/<slug>/certificate`). **Certificates do not expire** (owner's decision, 29 December 2026): only revoking ends one, `course_certificates.expires_at` is no longer used, and nothing may say "valid until" or "renew". From a year after it was issued or last marked (`opensAfterMonths`), a holder can take the optional **update exam** ($29, 24 questions, 3 attempts, signed-in only). Passing adds "Current as of" and the date, read by `currentAsOf` from the certificate's `history` (action `marked-current`, `on` is the day it was passed). One payment gives one mark: a pass ends what is left of the payment it came from and of no other (`attemptsAfterPass` in `lib/courses/renewal-attempts.ts`). In code, stored data and the product key it is still called a renewal (`kind: "renewal"`, `renewal:<slug>`, `renewal_attempts_left`, `?mode=renewal`); on screen it never is. A final exam gates the certificate (`finalExam` in config: 48 questions shared evenly across the course's sections by `spreadCounts`, so adding a section never lengthens the paper; 80%, 3 attempts per round; after a failed round only the lessons on the topics missed in its last attempt are unread again (`lessonsForSections`, `applyUnreadLessons`), everything else is kept, and a 30-day cooldown starts). Papers are drawn server-side from `course_content` kind `exam` (seeded from `examQuestions`, never sent to browsers whole) plus generated questions (`lib/courses/exam-variants.ts`); grading is server-only and learners see per-topic scores, never answers. Exam code: `lib/courses/exam*.ts`, `/api/courses/<slug>/exam`, `/courses/<slug>/learn/exam`, admin support at `/api/admin/exams`; tests in `scripts/courses/test-exam.mjs`. Certificates live in `course_certificates` (migration `0022_course_certificates_and_exam.sql`, which also adds `course_exam_status` and `course_exam_attempts`), have a responsive credential page at `/certificates/<code>` (noindex; deliberately not a copy of the certificate), and download as a tagged A4 landscape PDF from `/certificates/<code>/pdf`, which renders the fixed-size design (`CertificateDocument`, 1123 by 794 CSS px, never responsive) from the chrome-free render target `/certificates/<code>/print` with `launchBrowser()`. Show the design elsewhere only through `CertificateScaled` (uniform scaling), and are managed at Admin → Certificates (rename, revoke, reinstate, manual issue; every change is kept in the row's `history`). Lessons can also contain `audit` blocks ("spot the issues": `components/courses/design-audit.tsx` draws the screen from private element data; the checkbox list is the full accessible control and the drawing is a pointer shortcut) and activities can carry a `figure` (design labs). Seventeen widgets live in `components/courses/widgets/`. Lessons can embed a third-party demonstration with a `video` block (`components/courses/lesson-video.tsx`): nothing loads from the video host until the learner presses play, and the block's written `summary` must carry the lesson without it. A course's `capstone` in config names the lesson whose `audit` screens become downloadable design files: `lib/courses/audit-svg.ts` draws them as named-layer SVG, served from the toolkit route as `capstone-screens.svg` and, once the capstone activity is complete, `capstone-solution.svg`. Questions marked `use: "readiness"` are kept out of lessons and the exam bank and feed the optional readiness check at `/courses/<slug>/learn/readiness` (one per section, drawn per visit, never saved). Team licence owners get a completion report on the team page and as CSV (`lib/courses/team-report*.ts`, `/api/courses/<slug>/team-report`): completion facts only, never notes, answers or scores, and seat holders are told on their course home page. Buyers download an annotation kit SVG and a tagged checklist PDF from `/courses/<slug>/learn/toolkit` via `/api/courses/<slug>/toolkit/<file>`; the PDF renders `/toolkit/<slug>/checklist` with a short-lived HMAC token (`lib/courses/toolkit-token.ts`, `TOOLKIT_SIGNING_SECRET` or the Clerk secret). Private content and pipeline: `~/accessibility-build-products/design/` (`EDITION-1.1-BRIEF.md` adds the edition 1.1 lessons, capstone and reference chapters; `build/assemble.py` holds the lesson order and sections). **Before any content change is seeded, `build/coursecheck.py` and `build/cuecheck.py` must pass**: they check that the checklist and exam cover all 55 A and AA criteria, levels, ratios, lesson references, claims lesson 1 makes about the course, near duplicates, audits and activities that give their answers away, and exam keys recognisable by wording (edition 1.2, 28 December 2026).
- **Course platform rules added with edition 1.2:** an exam attempt stores its own questions (`q` on each `PaperItem`), so questions can be retired or reworded after launch; never go back to ids alone. An attempt whose questions were not stored cannot be marked fairly: `voidAttempt` closes it without a score and gives it back. **The server's clock ends an attempt, never the learner's**: the paper and every save carry `now`, and a submission with `timeUp` is refused (`NOT_YET`) while time is left. Saves carry only changed answers, run one at a time and are merged with those already stored, so a slow save or a second tab cannot wipe out a newer answer. An attempt without a timer closes after `UNTIMED_DAYS` (7), and every place that offers it says so. The final exam never changes a certificate someone already holds; the certificate route only issues first certificates. Pages that read progress or the pass call `finalizeExpired` first, because an attempt that ran out may change both. Certificate and retake emails go to the account's current address. After an attempt learners see topics to study (`studyTopics`), never questions, and each topic links to its lesson through `lessonForSection`. The two generated contrast templates offer a grid of two ratios by two rules, and `test-exam.mjs` fails if an option can be picked by likeness or length. In skills courses a finished activity stays finished while its written answer is edited (`completionAfterEdit`), and `saveStudyState` drops a completion date the answers do not support. When an activity gets a new version, the learner's written answers are kept and shown as their answer from the earlier edition (`initialActivityState`). The capstone's corrected screens (`fixed`, `fixedExtra`, `annotations` on an audit block) must pass through `withoutAuditSolutions` before any client component gets the lesson. Drawings go through `Drawing` (`components/courses/drawing.tsx`), which offers a larger view when their text is under 12 px (`lib/courses/drawing-scale.ts`). "(see Lesson title)" in lesson text becomes a link when shown (`lib/courses/lesson-links.ts`). `/courses/accessible-design/sample` shows one full lesson free, always rendered on request and kept out of the assistant index, which is public. `/api/cron/courses` (daily, `CRON_SECRET`) tells learners when their wait after a failed round is over, only if they still hold a seat on a license that is not revoked; each email is recorded in the row's history before it is sent. **Release notes** in `build/assemble.py` are shown to learners on the course home page, so every claim in them must be true. Color vision matrices are Machado 2009, as in Chrome and Firefox. **Tool verdicts are pure and tested**: what the "Try it" tools say about an answer or a design lives in `lib/courses/writing-checks.ts` and `lib/courses/design-checks.ts`, and `test-writing-checks.mjs` (good and poor answers) and `test-design-checks.mjs` (every combination) must pass; a tool never marks a good answer wrong and never describes something that is not on the screen. A tool that measures the page uses `watchLayout` (`components/courses/widgets/watch-layout.ts`), because the site's reduced motion rule gives every element a 0.01 ms transition and a single measurement after a render reads the old layout. `useAnnouncer` stays silent until the person does something, and saving only the reader's place shows no save message. A focus ring in course code draws its dark band with `outline`: Safari drops `box-shadow` on native controls. A button that waits for the server, or that its own press makes unavailable, is a `SteadyButton` (`components/courses/steady-button.tsx`), never natively `disabled`, which drops keyboard focus. Course pages must not scroll sideways at 320 px with the course's own 150% text and wide spacing: text beside an icon or checkbox needs `min-w-0 break-words`, and a preview must never set the width of its own frame.
- **Course saving, exam state and layout rules (28 December 2026):** the save queue in `hooks/use-study-progress.ts` outlives the lesson on screen, and every page load keeps its recovery copy under a key of its own (never one from `sessionStorage`, which a duplicated tab copies). What is left on a device is offered, never applied, except answers to lesson questions, which are sent again. A conflict is shown only when there really are two versions to choose between. Only a section of the lesson (`c<n>-<n>`) is saved as the reader's place, never the skip link. Back shows a page's first data again, so pages that show progress carry `RefreshOnReturn`. **`finalizeExpired` runs before anything reads or decides on progress, a pass or the update exam**, because an attempt that ran out may change all three. Marking an attempt and what follows from it (the wait, the unread lessons, the mark on a certificate, the attempts that end) happen in one transaction. A result carries what is left (`attemptsLeft`, `cooldownUntil`), so the results screen never depends on a second request. The course home gets `getExamStanding` and must agree with the exam and certificate pages. A moment written by the server is in UTC and says so (`formatUtcMoment`); only the exam screen shows the learner's own time. `adminExamAction` takes a request id, so a second press after a lost reply grants nothing twice; when no reply arrives, a screen says "We could not confirm that", never that it failed. Course support actions are written to the audit log. **Layout:** "Try it" tools size their columns by the room they have (container queries, `wPair` in `components/courses/widgets/ui.ts`), not the window; samples with exact spacing carry `data-own-spacing`; drawings never inherit the reader's letter spacing. `npm run test:fit` checks every lesson at eight window widths from 320 to 1920 px, with text at 100%, 130% and 150% and both spacings (about 7 minutes; do not edit code while it runs, because a reload stops it).
- **More course rules from the edition 1.2 reviews (28 December 2026):** an effect that follows the section in the address must not depend on data that `router.refresh()` replaces, or "Lesson read" throws the reader back up the page. An exam page that was left stops retrying its saves (a late retry could bring an old answer back). 401 and 403 are never described as a lost connection: the message says the person is signed out or has no access (`NOT_SAVED` in `exam-app.tsx`, `errorMessage` in `use-study-progress.ts`). An attempt without a timer is marked when its days are over, like a timed one. The wait after a failed round runs from the end of the attempt, not from the visit that found it over, and `ExamStanding.roundFailed` lets the course home say why some lessons are unread again. A refund takes back only that order's unused update exam attempts. The refund numbers live in `COURSE_REFUND` (`lib/courses/config.ts`). Support can give update exam attempts only to someone who holds a certificate (`holdsCertificate` in `adminExamLookup`). **Course refunds** (`app/refund/page.tsx` section 2.2, owner's decision, 29 December 2026, for all three courses): in full within 14 days if no more than 5 lessons are marked as read and no exam has been started; the sales pages' refund answers and the policy must say the same. "Spot the issues" results are stored per person, and answers to retired questions are dropped instead of blocking a save. Word counts treat each character as a word in scripts written without spaces. The focus order tool's rule (`focusOrderProblem` in `lib/courses/design-checks.ts`) is tested over all 40,320 orders. Lesson tables and result lists follow the width of their container, not the window, and every dialog must stay usable at 320 by 256 px with 150% text. Where a whole dialog scrolls, Radix moves focus from the last control to the first, and back, without scrolling to it: scroll it into view for keyboard use, as `display-settings.tsx` does. A hover state that looks the same as selected fails in the states tool. The chart rule for alt text accepts an answer that points to the data table, and a denied fall ("without any decline") is not a fall: when a rule in `writing-checks.ts` changes, add good answers as well as poor ones to its test. In a sentence it is "the CPACC Crash Course" but "Accessible Design for Designers" (`named` in `lib/email/course-emails.ts`).
- **Credit-based system:** Users purchase credits, AI tool usage deducts credits. Core logic in `lib/credits.ts` and `lib/billing/`. API routes check credit balance before making AI calls.

## AI Integrations

- **OpenAI:** GPT-4 Vision for image accessibility analysis, text generation for code/reports
- **Anthropic Claude:** called through OpenRouter (the OpenAI-compatible client); there is no direct Anthropic SDK dependency
- **Streaming:** Some routes use Web Streams API (`ReadableStream`) for streaming AI responses
- **Rate limiting:** Applied to AI-powered endpoints to prevent abuse
- **Outbound requests (AccessibilityBuildBot):** every tool that fetches someone else's page must identify as AccessibilityBuildBot and sign with Web Bot Auth so Cloudflare can verify it: use `withRenderedPage` (`lib/render/browser.ts`), `botFetch`/`botHeaders` and `assertRobotsAllow` (`lib/bot/fetch.ts`), or `identifyPageAsBot` (`lib/bot/page.ts`). Never send a bare `fetch` or a fake browser user agent to an outside site. Keep `/bot` (`app/bot/page.tsx`) true to what the bot does; Cloudflare revokes verified status when they differ. Details, go-live steps and the Cloudflare form values: `docs/accessibility-build-bot.md`.
- **Curb assistant:** the site-wide chat widget. `components/assistant/curb-launcher.tsx` (the button, mounted in `app/layout.tsx`) loads the panel `components/assistant/curb-assistant.tsx` on first open, so the panel's code is not in the page shell; it posts to `app/api/assistant/route.ts`, which searches `lib/assistant/site-index.json` and streams an answer from `anthropic/claude-haiku-5.5` via OpenRouter (`ASSISTANT_MODEL` overrides). The index is built from prerendered HTML: run `npm run build && npm run assistant:index` after content changes and commit the JSON. Name, limits and private routes live in `lib/assistant/config.ts`.

## Conventions added December 2026

- **Charging and free tries:** reserve before any paid or Chrome work, settle on success, refund or release on failure. Signed-in: `reserveCredits` / `settleCredits` / `refundCredits` in `lib/credits.ts` (pass the request's `x-idempotency-key` so a retry cannot charge twice). Anonymous: `reserveTrialUse` / `completeTrialUse` / `releaseTrialUse` in `lib/trial-usage.ts`; it fails closed for every tool that costs money. Prices come from `getToolCreditCost`, never a literal. `useCredits`, `hasEnoughCredits`, `checkTrialLimit` and `recordTrialUsage` are deprecated. Refusals are returned, never thrown, from server actions.
- **Client IP:** only `getClientIp` in `lib/client-ip.ts` (it trusts what Vercel sets and ignores `cf-connecting-ip`, which a visitor can forge because DNS is not proxied).
- **Rate limits:** presets in `lib/rate-limit.ts` (`aiToolRateLimit`, `fetchToolRateLimit`, `crawlToolRateLimit`, `billingEventRateLimit`) and `urlToolRateLimit` in `lib/render/route.ts`. They are per serverless instance; a Vercel firewall rule is the durable layer. Every route that calls a model, launches Chrome or fetches someone else's page has one.
- **Payments:** the Dodo webhook fulfils only after `verifyPaymentMatchesOrder` (`lib/billing/dodo-verify.ts`) confirms the checkout session and product. A wrong session or product is refused and the owner alerted; a short amount on a confirmed payment is fulfilled with an alert.
- **Email:** senders live in `lib/email/service.ts` and go through `lib/email/send.ts` (`after()`, Resend idempotency key). Marketing email always carries the unsubscribe link and `List-Unsubscribe` headers (`lib/email/unsubscribe*.ts`, `/unsubscribe`, `/api/unsubscribe`; optional `EMAIL_UNSUBSCRIBE_SECRET`) and skips unsubscribed addresses. The welcome email is sent once per new user from the Clerk webhook whichever path created the row (`metadata.welcomeEmailSentAt`). No marketing email is sent on sign-up.
- **Leads:** the contact forms post to `/api/contact`, which saves project enquiries to `prospects` (tier `inbound`) through `app/api/contact/inbound-lead.ts`, notifies the owner and acknowledges the sender; Formspree is only the fallback. The privacy page describes this: keep it true when the flow changes.
- **Analytics:** never import `posthog-js` directly; use `capture`, `identify` and `reset` from `lib/analytics/capture.ts`, which load the library only after consent.
- **Related links:** `components/seo/related-content.tsx` is a server component; always pass `excludeUrl` with the page's own path.
- **Site search:** the header search reads `/search-index.json` (built from `lib/assistant/site-index.json` and `lib/tool-catalog.ts`), so rebuilding the assistant index also refreshes search.
- **Facts that appear on many pages** come from one place: `lib/data/site-facts.ts` (audit price range, disability prevalence, automated-testing coverage), `lib/data/wcag-version-by-law.ts`, `lib/data/en-301-549-citation.ts`. Corrections are recorded in `lib/data/corrections-log.ts`, shown on `/corrections-policy`.
- **Admin portal** (`app/admin/layout.tsx` draws the owner's preferred sidebar once with `AdminShell` from `components/admin/admin-layout.tsx`, so moving between admin pages keeps it on screen and `loading.tsx` fills only the content area; each page's own `AdminLayout` wrapper is a pass-through inside it. The dashboard's charts come from `lib/admin/dashboard-charts.ts` (India time, 30 days and 12 weeks) and `components/admin/dashboard-charts.tsx`, each with a keyboard tooltip and a table of its numbers. `/admin` is a focused workspace, so no site overlays or analytics there). **Contact** (`/admin/contact`, `lib/contact/queries.ts`) is where inbound enquiries are read and answered: the contact form, free scan unlocks, the Curb lead form and onboarding all write through `recordInboundEnquiry` (`lib/prospects/inbound.ts`) into the `prospects` table (tier "inbound", or an enquiry recorded on an existing row), and lead emails link to `/admin/contact/<id>`. Status changes and notes go through `PATCH /api/admin/prospects/[id]`. Outbound prospecting was retired on 15 December 2026 at the owner's request: the Prospects screens, the send route and the daily prospecting task are gone or switched off, and the researched rows stay in the table, hidden. `/admin/prospects` forwards to Contact. Do not bring outreach screens back without asking. Credit grants and campaigns take a client-generated idempotency key or campaign id, so a retry never repeats them. Every state-changing admin action calls `logAdminAction`. Run `npm run test:admin` after changing any of this.
- **Guides:** long-form guides share one layout, `components/guides/guide-page.tsx` (`GuideHero` with an "At a glance" card, `GuideBody` with the sticky contents rail, `GuideSection`; text keeps a readable measure while tables, code and demos go wide). `GuideShell` renders the same layout for the newer guides. The list on `/guides`, its search and its filters read `lib/guides/catalog.ts`: add new guides there, with `demo: true` once the page has one. **Live demos** sit at `#try-it`, one client component per guide in `components/guides/demos/`, built on `GuideDemo` (built right against broken on purpose) or `GuideLab` (change it and see) from `components/guides/demo/`. The accessible version runs on the page; the broken one runs in `BrokenExample`, a sandboxed frame whose failures must be behavioural, because axe scans frames too (no landmarks, no h1 or h2, no static violations). The log records real focus and state, and is deliberately not a live region. `TabKeyNote` in `guide-demo.tsx` tells Safari and Firefox readers how Tab differs there. Test a demo with real key presses in Chrome, WebKit and Firefox (Playwright has the last two), and check every claim in a guide against the spec, not memory; a substantive fix gets an entry in `lib/data/corrections-log.ts`.
- **URL Auditor, "What changed":** a saved audit is compared with the user's previous audit of the same page (`lib/url-audit/compare.ts`, pure; `getAuditChanges` in the auditor's actions; `components/tools/url-auditor/audit-changes.tsx`). A missing finding counts as "No longer found" only when its check ran again on what looks like the same page; otherwise it is "Couldn't re-check". Never call it fixed. Audits from before November 2026 stored one example element per rule and ran fewer checks, so their counts and scores are never compared. A new `ab-` rule or scan step needs an entry in `checkForRule`. "Check again" starts a charged run, so its cost is always shown. Tests: `scripts/tools/test-url-tools.mts`. Two checks were corrected on 28 December 2026 and must stay that way: `ab-required-not-exposed` reports only an asterisk the form does not explain, for review (a label that says "required" meets W3C technique H90), and a text field that shows its text cursor has visible focus (`withTextCursors` in `lib/url-audit/text-cursors.ts`, shared with the Focus Order Checker so the two tools agree). `correctedSince` in `compare.ts` tells a returning user when a finding went away because a check changed.
- **Single sources added 28 December 2026:** screen reader commands live in `lib/data/screen-reader-commands.ts`, each with its vendor document, and the screen reader guides must agree with it. The EAA product and service lists live in `lib/law-finder/eaa.ts`; the Law Finder and the EAA Scope Checker both read them (products are covered whoever buys them, the consumer test and the microenterprise exemption are for services only, and a microenterprise is fewer than 10 persons and a turnover or a balance sheet total of no more than EUR 2 million). Alt text and post limits are stated only where the platform itself states one (`lib/alt-text-quality.ts`, `lib/social-post/platform-limits.ts`). A deadline row added or re-read between full reviews carries `checkedOn` (`lib/data/compliance-deadlines.ts`).
- **Page monitoring** (`lib/monitoring`, `/dashboard/monitoring`, migrations `0024_page_monitors.sql` and `0025_page_monitor_check_tool.sql`): a separate, signed-in product, not part of the URL Auditor. At the owner's request the auditor mentions it only in one call to action after a report (`components/tools/url-auditor/monitor-cta.tsx`), and signed-out visitors see nothing else about it apart from the disclosures on `/bot` and `/privacy`. Its screens are `components/monitoring/` (overview, setup, one page, one report), loaded by `lib/monitoring/dashboard.ts` and changed through `app/actions/page-monitor-actions.ts`; how things are worded is in `lib/monitoring/view.ts`. Audits that monitoring runs are kept out of the auditor's History and "What changed" (`notByMonitoring` in `lib/url-audit/store.ts`), so the migrations must be applied before the code is deployed. **It is on only where `CRON_SECRET` was set when the site was built** (`next.config.mjs` turns that into `NEXT_PUBLIC_PAGE_MONITORING`, read through `MONITORING_ON` in `lib/monitoring/switch.ts`): elsewhere, local copies included, its links and call to action are gone, its pages are 404 and its tables are never read. Changing the secret needs a redeploy. Vercel Cron calls `/api/cron/monitors` every 15 minutes with that secret as the bearer token. `job.ts` claims one due page at a time (`FOR UPDATE SKIP LOCKED` plus a 10-minute hold) and `process.ts` takes its turn: a daily signed light check (`fingerprint.ts`), then, only when the page changed and the owner's limit allows, a month has passed, or the owner pressed "Audit now" (`audit_requested_at`), a credit hold and a full audit. New critical or serious problems get a second audit 30 minutes later; only what is still there is emailed. **Paid with credits only, and no scan is free** (owner's decision, 23 December 2026; a free page and a monthly plan were turned down): a daily check costs `page_monitor_check` (1), a day with a full audit costs the audit (5) instead of the check, and the second audit is part of the first one's price. A turn is charged once or not at all: a check that fails, is blocked or is put off costs nothing, and neither does opening a page during setup or "Check again", which only ask whether we can get in. Prices come from `lib/credits.ts`; what is said about them is in `costSentence` and `monthSentence` (`rules.ts`). When the balance is below the most the account's pages can use in a week, `job.ts` sends one warning (event `credits_low`, once in 7 days). When a check or audit cannot be paid for, every running page of the account pauses together with one email, and Resume on any of them restarts all that stopped for that reason. `known_rules` is what the owner already knows, so nobody is told twice. There is no proof of ownership (the owner removed it on 23 December 2026). What stands in for it: **scheduled visits obey `robots.txt` in full, `User-agent: *` included** (scope `"scheduled"` in `lib/bot/fetch.ts`), read again before every light check (`light-check.ts`), and a refusal pauses the page at once. When a site keeps the bot out (`blocked_by`: `robots` or `firewall`, from `PublicUrlError.block`), the setup form, the page's screen and the email show how to allow it; those steps live once in `lib/bot/allow.ts` and are public at `/bot#allow`. "Check again" (`checkAgain`) looks at once and turns monitoring back on. Rules that must hold: never save or charge for an audit of a blocked or replaced page, never email an unconfirmed problem, and keep `/bot`, `/privacy` and the Cloudflare listing (`docs/accessibility-build-bot.md`) true to what it does. Dates are written from JavaScript, never the columns' `now()`, which follows the database's time zone. `process.ts` takes everything external as `MonitorDeps`; tests are `scripts/tools/test-monitoring.mts` (in `test:tools`) and `npm run test:monitoring-db`, which needs a throwaway local PostgreSQL (steps in the file).
- **Next steps on reader pages:** `components/next-step.tsx` (the free scan plus at most one specific, priced link). Never a bare "hire us" call to action.

## Important Rules

1. **Never commit secrets.** Use `.env.local` for all API keys. The `.env` file must not contain real credentials.
   **Never write, move or delete a `.env*` file as a side effect.** On 23 December 2026 a test script overwrote the real `.env.local`, which is not in Git. A script that sets up a test copy starts with `set -euo pipefail`, uses full paths, stops unless it is really inside the copy, and passes test values as environment variables. To restore the file: `npx vercel env pull` into an empty folder with `--environment=development`, then compare before copying it in. `DATABASE_URL` there is the live database.
2. **`typescript.ignoreBuildErrors: true`** is set in `next.config.mjs` — this is known tech debt. Do not rely on builds catching type errors; run `npm run type-check` separately.
3. **`serverExternalPackages`** in `next.config.mjs` must include `razorpay`, `puppeteer-core`, `@sparticuz/chromium-min`, `puppeteer`, `axe-core`, `@sanity/client` and `get-it`. These packages break if bundled by Turbopack (the two Sanity packages otherwise load their browser build on the server). `puppeteer`, `puppeteer-core` and `pdfjs-dist` are pinned to exact versions in package.json: the first two must match the `@sparticuz/chromium-min` pack, and pdf.js changes its options between minors. Nothing in package.json may use `latest`; the Radix packages with files in `patches/` are pinned exactly.
4. **`_disabled/` directory** contains shelved features. Never import from it.
5. **Accessibility first.** This is an accessibility platform — all components must meet WCAG 2.2 Level AA. Use semantic HTML, ARIA attributes, keyboard navigation, and sufficient color contrast.
6. **Use `cn()` for classes.** Always use `cn()` from `@/lib/utils` when combining Tailwind classes conditionally.
7. **Font:** Mona Sans via `next/font/google` with `--font-sans` CSS variable.
8. **Images:** `next/image` with remote patterns allowing all HTTPS hosts. SVG allowed via `dangerouslyAllowSVG`.
9. **Component library:** shadcn/ui components in `components/ui/` are generated code. Extend by wrapping, not editing.
10. **Turbopack** is the default bundler for dev. If a package fails in dev but works in production build, check if it needs adding to `serverExternalPackages`.

## Environment Variables

Required env vars (set in `.env.local`):

```
# App
NEXT_PUBLIC_APP_URL=

# Database
DATABASE_URL=

# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=            # svix signing secret for /api/webhooks/clerk

# OpenAI
OPENAI_API_KEY=

# Anthropic
ANTHROPIC_API_KEY=

# Stripe
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# Dodo Payments (payment provider)
DODO_PAYMENTS_API_KEY=          # dodo_test_... or dodo_live_...
DODO_PAYMENTS_WEBHOOK_KEY=      # whsec_..., from Admin > Billing > Set up webhook
DODO_PAYMENTS_ENVIRONMENT=      # test_mode | live_mode (optional; inferred from the key)
BILLING_PROVIDER=dodo

# Razorpay (legacy, past orders only)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# Sanity CMS
NEXT_PUBLIC_SANITY_PROJECT_ID=
NEXT_PUBLIC_SANITY_DATASET=
SANITY_API_TOKEN=

# Email
RESEND_API_KEY=

# OpenRouter (optional)
OPENROUTER_API_KEY=

# Page monitoring: Vercel sends this to /api/cron/monitors. Any long random string; set in Vercel Production.
CRON_SECRET=

# AccessibilityBuildBot Web Bot Auth signing key (optional locally; set in Vercel Production)
WEB_BOT_AUTH_PRIVATE_KEY=       # node scripts/bot/generate-web-bot-auth-key.mjs --write
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
