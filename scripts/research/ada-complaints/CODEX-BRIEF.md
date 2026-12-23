# Brief: "What ADA website lawsuits actually allege" (data collection and analysis)

You are building the dataset and findings for a research article on Accessibility.build. Read
`AGENTS.md` (repo conventions) and `scripts/research/ada-complaints/README.md` (the study design)
before writing any code. The design is fixed; this brief says how to carry it out.

## Goal

Collect the federal complaints filed in 2026 that accuse a business of an inaccessible website or
app under ADA Title III, code what each one alleges, measure how much text is shared between
complaints, and produce publishable aggregate numbers with their denominators.

## Hard rules

1. **Token.** The CourtListener API token is in `.env.local` as `COURTLISTENER_API_TOKEN`. Read it
   from the environment. Never print it, log it, write it to any file, or commit it. Send it only
   as the header `Authorization: Token <token>` to `www.courtlistener.com`.
2. **Politeness.** At most 1 API request per second, and at most 1 file download per second from
   `storage.courtlistener.com`. Cache every response on disk and never fetch the same thing twice.
   Back off and retry on 429 or 5xx (exponential, max 5 tries). Use a descriptive User-Agent such
   as `AccessibilityBuildResearch/1.0 (ADA complaints study)`.
3. **Privacy.** All downloaded documents and per-case rows go in `research-data/ada-complaints/`
   (already gitignored). Nothing that names a plaintiff, a defendant, a website domain or a docket
   number may appear in any committed file, in `lib/`, or in `aggregates.json`. Aggregates only.
4. **Scope of changes.** New code goes in `scripts/research/ada-complaints/`. Do not touch anything
   under `scripts/prospecting/`, `data/`, the prospects database, or any app page. Do not run
   `npm audit fix` or change dependencies.
5. **No git.** Do not commit, push or create branches. Leave the work in the tree for review.
6. **Honesty.** If a number cannot be measured, record why. Never estimate a figure and present it
   as measured. Every published percentage carries its denominator.
7. **Writing.** Any prose you write (reports, comments in findings) uses no em dashes.

## Tools available

Node 22 (repo `node_modules`), Python 3.14, `pdftotext` (Homebrew poppler). `pdfjs-dist` is in
`node_modules` as a fallback. No new dependencies; Python standard library only.

## Phase 1: Check API access (stop if this fails)

- Call `GET https://www.courtlistener.com/api/rest/v4/search/?type=rd&q=...` with the token and
  confirm a 200 with results. Then check which of these work for this token and record the result
  in `research-data/ada-complaints/access.json`: `/api/rest/v4/dockets/{id}/`,
  `/api/rest/v4/recap-documents/{id}/` (does it return `plain_text`?),
  `/api/rest/v4/parties/?docket={id}`, `/api/rest/v4/attorneys/?docket={id}`.
- Confirm search field names against https://www.courtlistener.com/help/api/rest/search/ (or an
  `OPTIONS` request). Do not guess field names; the ones below are what we expect.
- **Stop and report** if search returns 401 or 403 with the token.

## Phase 2: Build the frame and measure coverage

Write `fetch-frame.mjs` (or `.py`).

- **Candidate dockets:** RECAP search (`type=r`), filed 2026-01-01 to 2026-11-30, nature of suit
  446, with a query wide enough to catch website and app claims, for example:
  `(website OR "web site" OR "mobile application" OR app) AND ("screen reader" OR "screen-reader" OR JAWS OR NVDA OR VoiceOver OR TalkBack OR WCAG OR captions)`.
  Run it twice: once with `available_only` off (all dockets, to measure coverage) and once with
  it on. Follow cursor pagination (`next`) to the end.
- **Complaint documents:** RECAP document search (`type=rd`) over the same date range for
  documents numbered 1 or described as a complaint, `available_only` on. Keep `docket_id`,
  document id, `document_number`, `description`, `page_count`, `filepath_local`, court, dates.
- Save raw pages to `raw/search/*.json` and a flat `frame.jsonl` (one line per docket: docket id,
  court, date filed, nature of suit, cause, case name kept only in this gitignored file, whether a
  complaint is available, the complaint document id and storage path).
- **Coverage report** to `coverage.md`: dockets found, dockets with a complaint available, by court
  and by month. Compare with the published 2025 federal total of 3,117 website lawsuits (Seyfarth
  Shaw, cited in the design) as context only.
- **Stop and report** if fewer than 200 complaints are available. Otherwise continue.

## Phase 3: Download and extract text

Write `fetch-complaints.mjs` and `extract.py`.

- For each available complaint, download the PDF from
  `https://storage.courtlistener.com/{filepath_local}` to `pdf/{document_id}.pdf` (skip if
  present). If the recap-documents endpoint returns `plain_text`, save it as well.
- Extract text with `pdftotext -layout` to `text/{document_id}.txt`. If the extracted text has
  fewer than 500 characters per 3 pages, treat it as a scan: use CourtListener's `plain_text` if
  available, else mark `needs_ocr` and exclude it from coding (count these).
- Remove the repeating page header lines (`Case 1:26-cv-... Document 1 Filed ... Page N of M`).
- Write `documents.jsonl`: document id, docket id, pages, characters, text source
  (`pdftotext`, `courtlistener`, `needs_ocr`).

## Phase 4: Eligibility and sample

Write `eligibility.py`.

- Apply the inclusion and exclusion rules in the README (website or app accessibility claim under
  Title III; drop physical-premises-only, employment, Title II, and amended complaints when the
  original exists). Rule-based first; anything the rules cannot decide goes to
  `eligibility-review.csv`, which you resolve by reading the complaint and recording one line of
  reason per case.
- One complaint per case. Link refiled cases by defendant domain and keep the earliest.
- If more than 600 are eligible, draw a seeded random sample of 600 stratified by court and month
  (`sample.json` with the seed and the ids). Otherwise use all.

## Phase 5: Code each complaint

Write `code.py`. Output `codes.jsonl`, one line per complaint, with every field in the README's
coding table. Guidance from complaints already read:

- **Split the text into sections.** Many complaints have a generic list introduced by words like
  "Common barriers encountered by blind and visually-impaired persons include". That list is
  `generic_barriers` (count its items). The barriers alleged for the defendant's site usually
  follow words like "Plaintiff encountered multiple accessibility barriers" or sit under
  "STATEMENT OF FACTS". Code only those as `site_barriers`.
- **Barrier categories:** use the category list in the README, each mapped to its WCAG 2.2
  success criteria. Keep a dictionary of phrases per category in code, not inline magic strings.
- **Scanner-language flag:** for each site barrier, set `matches_tool_wording` when the wording
  matches an automated checker's category name. Build the list from WAVE's published
  error and alert names (for example "Empty link", "Redundant link", "Linked image missing
  alternative text", "Missing form label", "Empty button", "Very low contrast", "Missing alternative
  text") and axe-core rule help text in `node_modules/axe-core`. Record which list matched.
- **Screen readers, WCAG version, device, task, visit-to-filing days, class action, state-law
  claims, overlay mentions, relief items:** regular expressions, each tested against the
  validation sample in Phase 6.
- **Exhibits:** from the docket entry description (for example "Accessibility Scan of ...",
  "Physician Letter").
- **Firm:** from the attorneys data if Phase 1 showed it is available, otherwise from the
  signature block. Store the firm name only in `codes.jsonl` (gitignored).

## Phase 6: Validate the coding

- Draw a seeded random 10% (at least 40) into `validation-ids.json`.
- For each, read the full complaint yourself, without looking at the rule output, and fill in the
  same fields in `validation.jsonl`. Then compare with `codes.jsonl` and write
  `validation-report.md` with agreement per field.
- Any field under 90% agreement: fix the rules and re-run, or recode that field by reading every
  complaint, or drop the field. Say which in the report.

## Phase 7: Boilerplate and aggregates

Write `boilerplate.py` and `aggregate.py`.

- **Boilerplate:** split each complaint into paragraphs; normalise (lowercase, collapse
  whitespace, replace party names, domains, dates, URLs, product names and numbers with
  placeholders); hash. Report the share of each complaint's paragraphs that also appear in at
  least one other complaint (overall, and within the same firm), and the share of each complaint
  that is site-specific (paragraphs mentioning the defendant's site, products or visit). Also find
  the largest groups of near-identical complaints (more than 90% shared paragraphs).
- **`aggregates.json`** (the only file that may later be published): for every coded field, counts
  and percentages with denominators; site-barrier categories ranked; share of site barriers that
  match tool wording; WCAG versions cited; screen readers named; days from visit to filing
  (median and quartiles); relief items; boilerplate shares (median, quartiles); coverage numbers;
  validation agreement per field; the run date and the query strings used. Firms appear only as
  `Firm A`, `Firm B` ordered by case count, unless the owner decides otherwise.
- **`findings.md`:** a plain-language summary of the ten most important findings, each with its
  number and denominator, plus a limitations section (RECAP coverage bias, scanned documents
  excluded, rule-based coding, federal courts only, state courts such as New York Supreme Court not
  covered).

## Done when

- `access.json`, `coverage.md`, `documents.jsonl`, `codes.jsonl`, `validation-report.md`,
  `aggregates.json` and `findings.md` exist in `research-data/ada-complaints/`.
- Every script in `scripts/research/ada-complaints/` runs end to end from cache with no network
  access, and the README in that folder gains a "Steps" table listing each command and its output.
- `git status` shows changes only in `scripts/research/ada-complaints/`.
- Your final message lists: complaints available, eligible and coded; the headline numbers with
  denominators; validation agreement per field; anything you could not measure and why.

Do not build the research page. That is the next step, done separately.
