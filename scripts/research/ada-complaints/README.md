# What ADA website lawsuits actually allege: study design

A content analysis of federal complaints that accuse a business of running an inaccessible website
or app under Title III of the ADA. Counts of these lawsuits are published every year (Seyfarth,
UsableNet, Accessibility.com). What the complaints actually say is not: which barriers they name,
how specific they are to the website sued, which screen readers and standards they cite, and how
much of the text is shared with other complaints.

Designed 14 December 2026. Code goes in this folder; **all downloaded complaints and per-case
codes live in `research-data/ada-complaints/`, which is gitignored.**

## Source and access

- **CourtListener RECAP archive** (Free Law Project). Complaints are public court records. On 14
  December 2026 a RECAP search for documents filed since 1 January 2026 matching `"screen reader"
  AND website AND "Americans with Disabilities Act"`, PDFs only, returned 1,488 documents.
  RECAP pages carry an OCR or text-layer transcript of each PDF.
- **Access route: the CourtListener REST API with a personal API token** (free account). The
  website and keyless API answer 403 or 401 to scripts from this machine, and the token route is
  the one Free Law Project documents for bulk use. Token in `.env.local` as
  `COURTLISTENER_API_TOKEN`; never committed, never printed. Requests are throttled well under
  the documented rate limit.
- **Coverage bias.** RECAP holds only documents someone has bought or uploaded. The archive is a
  convenience sample of filed cases, not a census. Measure coverage against the docket count for
  the same frame (dockets are listed even when no document is available) and against the published
  2025 federal total (Seyfarth: 3,117 website suits), and report it.

## Frame

- Federal district court civil cases, nature of suit 446 (Americans with Disabilities, Other),
  filed 1 January to 30 November 2026.
- Complaint (docket entry 1, or the first entry described as a complaint) available in RECAP.
- Included when the complaint alleges that a website or mobile app is inaccessible to the
  plaintiff. Excluded: physical-premises-only claims, employment claims, Title II cases against
  governments, and amended complaints when the original is available (record the amended one
  only when the original is not).
- One complaint per case. Duplicates and refiled cases are linked by defendant domain.

## Sample

All eligible complaints if there are 600 or fewer; otherwise a seeded random sample of 600,
stratified by court and filing month, with the seed and draw recorded.

## What is coded for each complaint

Structured fields, extracted by rules and spot-checked:

| Field | Values |
|---|---|
| Court, filing date, class action (yes or no) | from the docket and caption |
| Plaintiff firm | from the docket attorneys list |
| State-law claims | NYSHRL, NYCHRL, NY GBL 349, Unruh, other, none |
| Disability stated | blind or low vision, deaf or hard of hearing, mobility, other |
| Assistive technology named | JAWS, NVDA, VoiceOver, TalkBack, Narrator, unnamed screen reader, none |
| Device or platform | desktop website, mobile website, iOS app, Android app |
| Standard cited | WCAG 2.0, 2.1, 2.2, version not given, none; level if given |
| Generic barrier list present | yes or no, and its length |
| Visit dates and filing date | days from the last alleged visit to filing |
| Task attempted | buy a named product, book, find information, other |
| Exhibits | scan reports, screenshots, physician letter (from the docket entry description) |
| Overlay or widget mentioned | accessiBe or FTC order, any overlay vendor, none |
| Relief asked for | consultant, automated audits, user testing, policy or statement, training, monitoring, damages |

Barriers alleged **for the specific website**, kept separate from any generic list, coded into
categories mapped to WCAG 2.2 success criteria:

images without text alternatives (1.1.1); empty or unclear links (2.4.4); redundant links (no SC,
an advisory check); linked images without text (1.1.1, 2.4.4); missing or duplicate page titles
(2.4.2); broken links (no SC); form fields without labels (1.3.1, 3.3.2, 4.1.2); unlabelled
buttons (4.1.2); keyboard access or traps (2.1.1, 2.1.2); focus order or visibility (2.4.3,
2.4.7); headings and structure (1.3.1); pop-ups and dialogs (2.4.3, 4.1.2); menus; carousels and
motion (2.2.2); CAPTCHA (1.1.1); colour contrast (1.4.3); video captions (1.2.2); PDFs; checkout
or cart steps; other.

Each site-specific barrier is also flagged when its wording matches an automated checker's own
category name (for example WAVE's "Empty link", "Redundant link", "Linked image missing
alternative text"; axe rule help text), which is the measurable sign that the allegation came
from a scan rather than from a described use of the site.

## Boilerplate

Text similarity between complaints: paragraphs normalised (case, whitespace, names, domains,
dates and product names replaced with placeholders), then the share of each complaint's paragraphs
that appear in at least one other complaint, overall and within the same firm. Also the share of
each complaint that is site-specific (paragraphs that mention the defendant's site, products or
visit) against the share that is shared text.

## Checking the coding

A seeded random 10% of complaints (at least 40) are coded twice: once by the rules and once by a
person reading the full text. Agreement is reported per field. Fields below 90% agreement are
recoded by hand for the whole sample or dropped.

## Publication rules

- Aggregates only. No plaintiff is named anywhere (individuals, even when the record is public).
- Defendants are not named in the findings; industry and size bands only.
- Open owner decision: whether plaintiff law firms are named with their counts (public record,
  and industry reports do name them) or reported as Firm A, B, C.
- Quotes from complaints are short and attributed to the court record, never to a person.
- Not legal advice; the page says what complaints allege, not whether the allegations are true.
