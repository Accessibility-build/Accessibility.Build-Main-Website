---
status: LIVE from 14 December 2026 (app/guides/what-to-expect-accessibility-audit/page.tsx)
url: https://accessibility.build/guides/what-to-expect-accessibility-audit
seo_title: "What to Expect From an Accessibility Audit"   # 42 characters
meta_description: "An accessibility audit from first call to retest: scoping, access, testing, report, fixing and retest. What you provide, how long it takes, what to skip."   # 153 characters
target_queries:
  - what to expect from an accessibility audit
  - accessibility audit process
  - how long does an accessibility audit take
  - accessibility audit scope
  - accessibility audit retest
  - accessibility audit red flags
companion_guide: https://accessibility.build/guides/accessibility-audit-report
research_date: 14 December 2026
---

# What an accessibility audit looks like, from first call to retest

An audit is a few weeks of work in clear stages. Knowing them helps you prepare, spot a weak supplier, and avoid paying for things you do not need. This guide follows an audit from the first call to the retest. It applies whoever you hire, us included, and it is honest about the parts you can skip.

## Short answer

A proper audit has six stages: scoping, access, testing, the report and a walkthrough, fixing, and a retest. Testing takes one to five weeks depending on how many templates, journeys and user roles are in scope. Fixing is your part, and it usually takes longer than the testing.

You do not need every page tested, every screen reader, Level AAA, a certificate or a score. You do need an agreed sample, manual testing with a keyboard and a screen reader, findings your developers can act on, and a retest that proves the fixes worked.

## The six stages at a glance

| Stage | What happens | What you do | Typical time |
|---|---|---|---|
| 1. Scoping | You agree the reason, the standard, the sample and what you will get | Answer questions, list your templates and key journeys | A call and a written quote |
| 2. Access | The auditor gets into everything in the sample | Set up test accounts, staging access and test payments | A few days. Most delays start here. |
| 3. Testing | An automated first pass, then manual, keyboard and screen reader testing | Answer the odd question and mention any releases | One to five weeks, by size |
| 4. Report and walkthrough | The findings are delivered and explained | Bring the people who will fix things to the call | A call of 30 to 60 minutes |
| 5. Fixing | Your team fixes the findings | Most of the effort in the whole process | Weeks for a small site, months for a large product |
| 6. Retest | The auditor checks each fixed finding | Ask for it once a batch of fixes is live | A few days |

## Stage 1: Scoping

A good auditor asks questions before quoting. If nobody asks, the price is a guess and so is the sample. These are the questions to expect, and why each one matters.

| Question | Why it matters |
|---|---|
| Why are you having this done? | It decides the deliverables. A demand letter needs dated evidence quickly. A tender needs a conformance report. A redesign needs findings before launch, while they are cheap to fix. |
| Which standard? | Usually WCAG 2.2 Level AA. EN 301 549 for EU public bodies and many European Accessibility Act cases, Section 508 for US federal work. Our [RFP clauses guide](https://accessibility.build/guides/accessibility-rfp-clauses) has a table by country. |
| Which templates and journeys? | These become the sample: the home page, listing and detail pages, search, sign-in, checkout, forms and account pages. |
| Are there logged-in areas or user roles? | Each role that sees different screens needs its own test account, and adds testing time. |
| Which third-party tools are on the site? | Chat widgets, payment forms, booking tools, maps and cookie banners. Your users meet them, so they count, even when only the vendor can fix them. |
| Are documents, video or apps included? | PDFs, video and native apps are usually scoped and priced separately from web pages. |
| Staging or live? | Test what users will get: staging if a launch is close, otherwise the live site. |
| When do you need it, and who will read it? | Developers need a findings register. A board needs a one-page summary. |

**The sample is smaller than people expect.** Auditors test kinds of pages, not every page. A site built from a handful of templates is tested through those templates, its key journeys from start to finish, and a few randomly chosen pages to check nothing was missed. The W3C’s method, WCAG-EM 2.0, adds random pages equal to 10% of the chosen sample for exactly that reason. For most sites that means tens of pages or screens, not hundreds. Our guide to [what a report contains](https://accessibility.build/guides/accessibility-audit-report#scope-sample-and-standard) explains how the sample should be written down.

**What the quote should state:** the standard, the sample (named templates and journeys), the testing methods and assistive technologies, what the report contains, how many retests are included and within what period, and the price, including what would change it. A quote that only says “WCAG audit, 50 pages” leaves all of that open.

## Stage 2: Access

Most delays happen here, not in testing. The auditor cannot start until they can reach everything in the sample. Have these ready:

- **Test accounts** for each role in scope. Never a real customer’s account, and never your own admin login.
- **Staging access**, if that is what is being tested, with passwords shared through a password manager or a one-time link rather than plain email.
- **Test payments**, so checkout can be finished without real money changing hands.
- **Realistic test data**: an order to view, a basket with items, a form with saved answers. Empty states hide problems.
- **One named contact** who can answer questions within a day.
- **Your release dates.** You do not need to freeze changes, but a release in the middle of testing can make some findings out of date, so the auditor should know.

## Stage 3: Testing

A real audit covers more than a scan. Across the sample, expect:

- An automated pass, as a first sweep rather than the test.
- A manual check of every WCAG criterion that applies, on every page or screen in the sample.
- Every journey completed with the keyboard alone.
- Screen reader testing with the combinations agreed at scoping.
- Zoom to 200% and 400%, reflow at narrow widths, and increased text spacing.
- Forms tested with wrong and missing input, so error messages get checked too.
- Timeouts, motion, and anything that moves or updates by itself.
- Phone-sized screens and touch, if mobile is in scope.

**Screen readers, realistically.** For most websites, one or two desktop pairs, such as NVDA or JAWS with Chrome on Windows, plus VoiceOver with Safari on an iPhone if many visitors use phones. WCAG-EM calls this list the accessibility support baseline and asks for it to be agreed with you up front. Testing every combination is not normal and not needed.

**Ask for blockers early.** If the auditor finds that keyboard users cannot complete checkout, you should hear that day, not two weeks later in the report. Ask whether they flag critical issues as they go.

**Expert audit or user testing?** Most audits are expert reviews. The W3C strongly recommends involving disabled people in evaluation but does not require it. For a first audit, fix the expert findings first. User testing pays off more once the basics work, because it finds what experts miss, such as confusing wording or a process that technically works but wears people out.

## How long it takes

Time depends on the number of templates, journeys, user roles and assistive technology combinations, and on whether documents are included. Page count matters much less. As a public reference point, our own fixed-price packages run as follows, counted from the day access and the sample are confirmed:

- **Essential Audit:** up to 5 page templates and 1 critical task flow, in 7 to 10 business days.
- **Product Audit:** up to 15 page templates and 3 critical task flows, in 2 to 3 weeks.
- **Complex Product Audit:** up to 30 page templates and 6 critical task flows, in 4 to 5 weeks.

Other providers will differ, but if someone offers a full manual audit of a large application in two days, they are most likely planning to run a scan.

## Stage 4: The report and walkthrough

You get the report, and you should get a call to go through it. Our guide to [what a good audit report contains](https://accessibility.build/guides/accessibility-audit-report) covers the document itself, part by part.

The call matters more than people expect. Findings get misread, severity gets questioned, and developers have questions that would otherwise turn into weeks of email. Bring a developer who will do the fixing, a designer, whoever owns the content, and someone who can decide priorities. Ask for the findings as a spreadsheet or CSV that imports into your issue tracker, not only as a PDF.

## Stage 5: Fixing

This is your team’s work, and it is most of the effort. Fix in this order rather than by page or by WCAG number:

1. **Critical and Serious findings on core journeys.** The things that stop people signing in, buying, applying or getting help.
2. **Shared components.** Header, navigation, buttons, form fields, dialogs. One fix in a component can close dozens of findings at once.
3. **Content.** Alt text, headings, link text and documents go to the people who write them, with a short guide so new content does not bring the problems back.
4. **Third-party tools.** Send findings to the vendor and ask for their conformance report. If they will not fix them, look for an alternative, or record the gap in your accessibility statement.

The auditor’s part at this stage is answering questions. Hands-on fixing is usually a separate service. Teams that fix in steady batches, a sprint at a time, tend to finish; teams that wait for one big push often do not.

Not everything has to be fixed. You can decide not to fix a finding, but write down the decision and the reason, so it is on record if anyone asks later.

## Stage 6: The retest

A retest checks each finding from the report again, using the original steps to reproduce, and marks it fixed, partly fixed or not fixed, with a date. A good auditor also checks that the fixes did not break anything nearby.

**What a retest does not do** is test pages or features added since the audit. That needs new testing. Ask for the retest once a batch of fixes is live, inside the period your quote allows, which is often 30 to 90 days.

**Why it matters:** the retest is your dated proof that the problems were fixed. You will want it for an accessibility statement, a conformance report, a customer’s questionnaire, or a reply to a complaint or [demand letter](https://accessibility.build/guides/ada-demand-letter). A report without a retest only proves that problems existed.

## After the audit

- **Publish or update your accessibility statement** from the retested findings. Our [statement guide](https://accessibility.build/guides/how-to-write-an-accessibility-statement) covers what the UK, EU and EAA rules ask for.
- **Write a VPAT or ACR** if customers or tenders ask for one, from the same evidence. See our [VPAT guide](https://accessibility.build/guides/vpat-accessibility-conformance-report).
- **Add automated checks to your build** so the common problems do not come back. Our [CI/CD testing guide](https://accessibility.build/guides/accessibility-testing-ci-cd) shows how.
- **Plan the next audit** for after a redesign or rebuild, before a tender that wants recent evidence, or roughly yearly if you release often. A small site that rarely changes can go longer, with spot checks on new templates in between. Only large, fast-changing products need full audits several times a year.

## What you can skip

Plenty gets sold with audits that most organisations do not need.

- **Testing every page.** A representative sample is the standard method, and it is what WCAG-EM describes.
- **Every screen reader and browser.** An agreed baseline of two or three combinations is normal.
- **Level AAA.** WCAG 2.2 itself advises against requiring AAA as a general policy for whole sites, because some content cannot meet every AAA criterion.
- **A certificate, seal or score.** No organisation certifies WCAG conformance, and the W3C warns that aggregated scores can mislead.
- **An overlay or accessibility widget.** It cannot fix problems built into your code. See our [guide to overlays](https://accessibility.build/guides/accessibility-overlays).
- **A legal opinion from the auditor.** Auditors test; lawyers advise. Give the report to your lawyer if you need advice.
- **A VPAT,** unless a customer or tender asks for one.
- **A full re-audit after fixing.** A retest of the findings is enough until the site changes substantially.

## Red flags before you sign

- Nobody asks why you want the audit, or which templates and journeys matter.
- A price per page with no discussion of a sample.
- No named tester, or no screen reader testing in the method.
- A promise of “100% compliance”, protection from lawsuits, or a badge for your site.
- A whole site audited in 48 hours.
- An overlay offered as part of the fix.
- No retest included or offered.
- They will not show a sample report. Asking for a redacted example is normal, and a good auditor will have one. Ours is public: see our [sample audit report](https://accessibility.build/sample-audit-report).

Our own audits follow the stages on this page. The [audit services page](https://accessibility.build/services/accessibility-audits) lists the sample, timeline, report contents and retests for each package, so you can check us against this list too.

## Frequently asked questions

### How much does an accessibility audit cost?

Published US prices put a website accessibility audit at roughly $1,500 to $5,500 for a small business site, about $100 to $250 per page, and $50,000 or more for large enterprise work. The number of templates, journeys and user roles drives the price far more than the number of pages. Our [audit cost guide](https://accessibility.build/guides/accessibility-audit-cost) lists who publishes which price.

### Should we fix the obvious problems before the audit?

If you have a week or two, yes. Run a free automated checker and fix what it finds, such as missing alt text, unlabelled form fields and low contrast. You then pay an expert to find the harder problems rather than to write down ones a tool could have caught. Do not hold the audit back for months chasing a clean scan, though.

### Can our own developers do the audit?

They can, and they should check their own work as they build. An independent audit is worth paying for when you need evidence that a customer, a regulator or a court will accept, or when you do not want the people who built the site marking their own work. Our guide on [how to audit a website](https://accessibility.build/guides/how-to-audit-website-accessibility) covers doing it in house.

### Do we need to stop releasing during the audit?

No. Tell the auditor when releases are planned, and note the version tested. A release in the middle of testing can make some findings out of date, so it helps to know which build each finding was seen on.

### Will the auditor fix the problems?

Usually not as part of the audit. Most audits include answering your team's questions about the findings. Hands-on fixing, if the auditor offers it, is normally a separate piece of work.

### How often should we have an audit?

After a redesign or rebuild, before a tender that asks for recent evidence, and roughly once a year if you release often. A small site that rarely changes can go longer between full audits, with spot checks on new templates and content in between.

## Sources

- W3C, WCAG Evaluation Methodology (WCAG-EM) 2.0, Group Note 23 July 2026. “Involving users”, Step 1.3 (support baseline), Steps 3.1 to 3.3 (sampling), Step 5.4 (aggregated scores): [https://www.w3.org/TR/wcag-em-2/](https://www.w3.org/TR/wcag-em-2/)
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2, section 5.2.1, Note 2 on Level AAA: [https://www.w3.org/TR/WCAG22/#cc1](https://www.w3.org/TR/WCAG22/#cc1)
- W3C WAI, Involving Users in Evaluating Web Accessibility: [https://www.w3.org/WAI/test-evaluate/involving-users/](https://www.w3.org/WAI/test-evaluate/involving-users/)
- Accessibility.build, Accessibility audit cost: published prices and ranges: [/guides/accessibility-audit-cost](https://accessibility.build/guides/accessibility-audit-cost)
