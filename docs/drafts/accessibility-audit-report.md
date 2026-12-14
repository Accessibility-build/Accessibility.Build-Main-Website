---
status: LIVE from 14 December 2026 (app/guides/accessibility-audit-report/page.tsx)
url: https://accessibility.build/guides/accessibility-audit-report
seo_title: "What a Good Accessibility Audit Report Contains"   # 47 characters
meta_description: "What an accessibility audit report needs, what is optional and what is padding: scope, sample, findings, severity and retests, with a worked example."   # 149 characters
target_queries:
  - accessibility audit report
  - wcag audit report
  - accessibility audit report example
  - accessibility audit report template
  - accessibility audit deliverables
  - accessibility issue severity
companion_guide: https://accessibility.build/guides/what-to-expect-accessibility-audit
research_date: 14 December 2026
---

# What a good accessibility audit report looks like

A good audit report lets your developers fix problems without calling the auditor, and lets you show later exactly what was tested and when. That takes fewer parts than most reports contain. This guide goes through each part: what it is, why it is there, and whether you actually need it. It applies to any audit, whoever does it, ours included.

## Short answer

Every report needs five things: what was tested (the scope and the sample), how it was tested, the findings, a summary a non-specialist can read, and a date. Each finding needs a location, the WCAG criterion it fails, a severity, what it does to a user, steps to reproduce it, evidence, and a direction for the fix.

Most of the rest depends on why you commissioned the audit. A result for every WCAG criterion matters if you will fill in a VPAT. A draft accessibility statement matters if you are required to publish one. A score, a certificate or a badge you never need.

This is not only our view. The W3C’s evaluation method, [WCAG-EM 2.0](https://www.w3.org/TR/wcag-em-2/) (a Group Note published on 23 July 2026), requires a report to record the scope, the sample and the outcomes of testing. It marks an evaluation statement, an aggregated score and machine-readable output as optional.

## Every part, and whether you need it

| Part | Do you need it? | Why |
|---|---|---|
| Summary | Always | The people who approve budgets will not read 60 findings. One page on what is broken and what to fix first is what gets the work funded. |
| Scope, sample and standard | Always | A list of problems means little without knowing what was looked at. “No issues on checkout” is worthless if checkout was never tested. |
| Method and test setup | Always, kept short | It lets someone else repeat the test, and shows what was not covered. No mobile testing means no mobile findings. |
| Findings | Always | This is the work you paid for. |
| Priorities | Yes, in a simple form | An order to fix things in. A column in a spreadsheet does the job; a project plan adds little. |
| Retest results | Yes, once you have fixed things | Dated proof that the fixes worked. You will want it for a statement, a customer or a complaint. |
| A result for every WCAG criterion | Depends | Needed if you will fill in a VPAT or report conformance criterion by criterion. A team that only wants to fix its site can do without. |
| Every instance of every issue | Rarely | An example plus a list of where else the issue appears is usually enough. A full instance list is an extra you ask for. |
| Code for every fix | Rarely | Every finding needs a direction. Code helps most for custom components, and little for a missing alt attribute. |
| Draft accessibility statement | Depends | UK and EU public bodies must publish one, and the European Accessibility Act requires covered services to publish similar information. Otherwise optional. |
| VPAT or ACR | Only if asked | A separate document for buyers and procurement teams, written from the audit evidence. |
| Automated scan export | Optional appendix | Handy for developers. It is not the report. |
| Score or percentage | No | The W3C says aggregated scores can be misleading, and WCAG itself has no rating scheme. |
| Certificate or seal | Never | No organisation certifies WCAG conformance, and a sample cannot prove that a whole site conforms. |

If you want a skeleton for the document itself, the W3C publishes a free [template for accessibility evaluation reports](https://www.w3.org/WAI/test-evaluate/report-template/) with eight sections, from the executive summary to appendices, and a [report tool](https://www.w3.org/WAI/eval/report-tool/) that follows WCAG-EM step by step.

## The summary

One or two pages, written for someone who will never open the findings. It should say:

- What users cannot do today, in plain words. For example: “Keyboard users cannot finish checkout, because focus is lost after the delivery step.”
- The three to five problems that matter most, and why.
- What was covered and what was not.
- What to do first.

What it should not do is give the whole site a verdict. WCAG-EM is plain about this: a WCAG conformance claim cannot be made for a whole website from a sample, because pages nobody tested can still fail. A summary can say that the sampled pages and journeys met WCAG 2.2 AA, or list the criteria that failed. It cannot honestly say “the site is compliant”. Whether you comply with a law is a legal question in any case, not a test result.

## Scope, sample and standard

This section answers one question: what exactly did you look at? It should name:

- **The standard and level.** Usually WCAG 2.2 Level AA, plus EN 301 549 or Section 508 if they apply to you.
- **What was in scope and what was not.** The site or app, logged-in areas, PDFs, and third-party tools such as a chat widget or a payment form. Anything left out should be listed with the reason.
- **The sample.** Every page or screen tested, by address or screen name, grouped by the template it stands for, plus the user journeys tested from start to finish.
- **Where and when.** Live site or staging, the dates, and a build or release number if you have one. Sites change, and a finding is only true for the version that was tested.

**The sample is where realism matters most.** Nobody tests every page of a large site, and nobody needs to. A site built from eight templates is mostly eight designs repeated with different content. WCAG-EM builds a structured sample: each kind of page, each important function and each complete process, such as checkout. It then adds randomly chosen pages, 10% of the structured sample on top, to check that the structured picks were representative. If the random pages turn up new kinds of problems, the sample was too small and grows. Our post on [choosing a representative sample](https://accessibility.build/blog/accessibility-audit-representative-sample) works through an example.

Journeys have to be tested as a whole. A checkout can pass page by page and still fail when focus is lost between steps, or when an error appears on the last step and nobody hears it.

## Method and test setup

Keep it short, but it has to be there. It should say:

- Which automated tool was used, and that it was a first pass rather than the test.
- Which browsers and assistive technologies were used. WCAG-EM calls this the accessibility support baseline and says it should be agreed with you before testing starts.
- Which checks were done by hand: keyboard, screen reader, zoom and reflow, text spacing, forms and error messages, mobile.
- Who tested. WCAG-EM lists the evaluator’s name among the things a report must include.
- Whether people with disabilities took part.

**What is realistic for assistive technology.** For a typical website, one or two desktop screen reader and browser pairs, such as NVDA or JAWS with Chrome on Windows, plus VoiceOver with Safari on an iPhone if many of your visitors use phones. Nobody tests every combination, and a report that claims to has probably tested none of them properly. Our [screen reader testing guide](https://accessibility.build/guides/screen-reader-testing) covers which pairs to choose.

**Users with disabilities.** The W3C strongly recommends [involving disabled people in evaluation](https://www.w3.org/WAI/test-evaluate/involving-users/) but does not require it, and most audits are expert reviews. That is fine, as long as the report says so. If a report says “tested by users with disabilities”, it should say who, how many, and what they did.

## How each finding should be written

Two rules shape the findings more than anything else.

**Group by issue, not by page.** If the same unlabelled icon button sits in a product card on 40 pages, that is one finding with a list of where it appears, not 40 rows. Your developer fixes the component once and all 40 are gone. WCAG-EM asks for at least one example of every criterion that fails, and calls it good practice to point out issues that repeat.

**Write it for the person who will fix it.** They were not there when it was found. Everything they need to see the problem, understand it and fix it belongs in the finding. WCAG-EM makes the same point: clear descriptions, steps to reproduce, severity, and screenshots or videos help teams fix issues faster.

| Field | What it holds | Why it is there |
|---|---|---|
| ID | A short reference such as F-012 | So tickets, emails and the retest can point at it. |
| Title | The problem in plain words | It is what people read when they scan the list. |
| Where | Page addresses, the template and the component | So it can be found, and fixed at the source rather than page by page. |
| WCAG criterion | Number, name and level, such as 4.1.2 Name, Role, Value (Level A) | It ties the finding to the standard, and later to your VPAT or statement. |
| Severity | A level from a scale the report defines | So the team knows what to fix first. |
| Who is affected | Which users, and what happens to them | It turns a rule into a reason, and helps people judge priority. |
| Steps to reproduce | Assistive technology, browser, the steps, what happened and what should have happened | So the developer sees it for themselves, and the retest checks the same thing. |
| Evidence | A screenshot, a code snippet, or a short video for things that move | A finding without evidence turns into an argument. |
| How to fix | A direction always, code where it helps | So the fix matches the actual problem. |
| Status | Open, fixed, partly fixed or won’t fix, with a date | Filled in at the retest. It becomes your record. |

### A finding written badly

> Buttons missing labels. WCAG 4.1.2. High. Fix: add ARIA labels.

Nothing in it is wrong, but nobody can act on it. Which buttons, on which pages? What happens to a user? Is “High” worse than a broken checkout or not? And “add ARIA labels” may be the wrong fix: a button with visible text needs no ARIA at all.

### The same finding written well

*Example finding from a fictional outdoor clothing shop*

**ID:** F-012

**Title:** Basket buttons on product cards have no accessible name

**Where:** Product card component. Seen on 14 of the sampled pages, including /shop/boots, the search results page and the Bestsellers row on the home page.

**WCAG criterion:** 4.1.2 Name, Role, Value (Level A)

**Severity:** Serious

**Who is affected:** Screen reader users hear “button” and nothing else, so they cannot tell what it does or which product it adds. Voice control users cannot say its name to press it.

**Steps to reproduce:**

1. Open /shop/boots in Chrome on Windows with NVDA running.
2. Press Tab until focus reaches the basket icon on the first product card.
3. NVDA announces “button” with no name. It should announce “Add Trail Runner 2 to basket, button”.

**Evidence:** A screenshot of the focused card, and the code below.

**How to fix:** Give the button a name that includes the product, and hide the icon from assistive technology. Visible text is better still if the design allows it.

**Status:** Open

```html
<!-- Now -->
<button class="card__basket">
  <svg viewBox="0 0 24 24"><path d="..." /></svg>
</button>

<!-- Suggested -->
<button class="card__basket" aria-label="Add Trail Runner 2 to basket">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="..." /></svg>
</button>
```

**Why Serious and not Critical:** every product page has its own labelled Add to basket button, so a screen reader user can still buy, only more slowly. If the card button were the only way to add items, this would be Critical. That reasoning, written down, is what separates a judgement from a guess.

## How severity should work

WCAG does not rank failures. Level A and Level AA say which criteria a conformance level includes, not how bad a failure is: a Level AA failure can block a purchase, while a Level A failure can be a small nuisance. So every report has to define its own scale and say what each level means.

Most reports use four levels, as our [accessibility clauses for an RFP](https://accessibility.build/guides/accessibility-rfp-clauses) do. The names vary between providers (some say High, Medium and Low instead), but the meanings should look like this:

- **Critical:** stops a keyboard or assistive technology user from completing a core task.
- **Serious:** makes a core task very hard, or blocks a secondary one.
- **Moderate:** causes difficulty, but there is a workaround.
- **Minor:** fails the standard with little effect on completing tasks.

Severity depends on where the problem is. Missing form labels on checkout can be Critical, while the same failure on a newsletter box in the footer may be Moderate. Two things suggest severity was not really judged: almost everything rated high, or severity copied straight from an automated tool. A tool’s impact rating describes the rule it checks. It does not know which page is your checkout.

## Parts that depend on why you are auditing

- **A result for every criterion.** A table marking each WCAG criterion as passed, failed or not applicable across the sample. You need it to fill in a [VPAT or ACR](https://accessibility.build/guides/vpat-accessibility-conformance-report), and it shows coverage at a glance. A team fixing its own site can work from the findings alone.
- **Every instance.** Worth asking for if pages are built by hand rather than from shared components, because then each instance is a separate fix. WCAG-EM treats it as an extra to agree at the start, not a default.
- **Code fixes.** Ask for code on custom widgets: menus, dialogs, date pickers, carousels. For content problems, such as missing alt text or vague link text, a clear direction is enough.
- **A draft accessibility statement.** Required if you are a UK or EU public body, and useful if the European Accessibility Act covers you. Otherwise optional. Our guide to [writing an accessibility statement](https://accessibility.build/guides/how-to-write-an-accessibility-statement) explains the rules.
- **A VPAT or ACR.** Only if a customer, a tender or a procurement team asks for one. It is built from the audit, not a replacement for it.
- **The format.** A PDF is fine for reading. Ask for the findings as a spreadsheet or CSV as well, so they import into Jira, Linear or GitHub Issues: nobody fixes 60 issues from a PDF. WCAG-EM mentions a machine-readable format called EARL; in practice a spreadsheet does the job.

## Signs a report is a scan with a cover page

An automated scan is useful and cheap, but it is a different product from an audit. In our [benchmark of four automated checkers](https://accessibility.build/research/accessibility-testing-tools-benchmark), each found only 40% to 63% of the 30 defects we planted on one page. Signs you have been sold a scan as an audit:

- Findings only of the kinds tools catch: contrast, missing alt text, missing labels, ARIA attributes. Nothing about keyboard order, focus, or what a screen reader says.
- Thousands of rows, one per instance, with no grouping.
- No list of pages tested, only “we scanned 500 pages”.
- No steps to reproduce with a screen reader, and no named tester.
- Severity that matches the tool’s impact labels exactly.
- A percentage score or a “compliance grade”.
- A certificate, seal or badge to put on your site.
- A whole site “fully audited” in a day or two.

Our guide to [automated and manual testing](https://accessibility.build/guides/automated-vs-manual-accessibility-testing) explains what each kind of testing finds. If you are still choosing who to hire, read [what to expect from an accessibility audit](https://accessibility.build/guides/what-to-expect-accessibility-audit) first.

## What we put in ours, and why

This is our site, so here is how our own audits measure up against this guide. Hold us to it.

- **Every package:** a sample agreed before testing starts, automated and manual testing with keyboard and screen readers, a severity-ranked issue register with evidence, a session to go through the findings, and at least one retest.
- **Essential Audit ($950):** stops there on purpose. A small site with one key journey needs a register its developer can work through, not an executive pack nobody reads.
- **Product Audit ($2,750):** adds an executive brief and a prioritised backlog with code guidance, because several teams and a manager will read it.
- **Complex Product Audit ($5,900):** adds a procurement-ready evidence package and a planning workshop, because regulated and enterprise buyers usually have to show their evidence to someone else.
- **Add-on:** a draft accessibility statement ($350), because not everyone needs one.
- **Never:** scores, certificates, badges or an overlay.

You can see what our findings look like before you buy: our [sample audit report](https://accessibility.build/sample-audit-report) is public, built on a fictional product. The full list for each package, including sample sizes and retest windows, is on our [audit services page](https://accessibility.build/services/accessibility-audits). Our [audit cost guide](https://accessibility.build/guides/accessibility-audit-cost) shows what other providers charge.

## Frequently asked questions

### How long should an accessibility audit report be?

Long enough to hold the findings and no longer. The summary fits on one or two pages. The findings for a small site are usually a few dozen rows in a spreadsheet. Length is not a sign of quality: a 200-page export of automated results is harder to work from than a 30-row register written by a person.

### Can an audit report say our website is compliant?

It can say whether the pages and journeys that were tested met the standard. It cannot prove the whole site conforms, because the W3C's evaluation method says a conformance claim cannot rest on a sample. Whether you comply with a particular law is a legal judgement, which your lawyer makes with the report in hand.

### Should we publish our audit report?

Usually not. Reports often contain internal addresses, test accounts and code. Publish an accessibility statement instead and keep the report as your evidence. The W3C's method notes that the report itself does not need to be public.

### What if we disagree with a finding?

Ask for the steps to reproduce and the evidence, and go through it together. A good auditor will explain the finding or withdraw it. If you decide not to fix something, mark it as won't fix with the reason, so the decision is on record.

### Do we need a VPAT as well as the audit report?

Only if customers or a procurement team ask for one. A VPAT, once filled in, is an Accessibility Conformance Report: a per-criterion summary written for buyers. It should be written from audit evidence, not instead of it.

### Is the W3C report template enough?

It is a good free starting point for the summary, scope and method. For the findings, most teams also need a spreadsheet or tracker with the fields this guide lists, because that is what developers work from day to day.

## Sources

- W3C, WCAG Evaluation Methodology (WCAG-EM) 2.0, Group Note 23 July 2026. Step 1.3 (support baseline), Steps 3.1 to 3.3 (sampling), Step 5 (reporting) and “Relation to WCAG 2 conformance claims”: [https://www.w3.org/TR/wcag-em-2/](https://www.w3.org/TR/wcag-em-2/)
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2: [https://www.w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/)
- W3C WAI, Template for Accessibility Evaluation Reports: [https://www.w3.org/WAI/test-evaluate/report-template/](https://www.w3.org/WAI/test-evaluate/report-template/)
- W3C WAI, WCAG-EM Report Tool: [https://www.w3.org/WAI/eval/report-tool/](https://www.w3.org/WAI/eval/report-tool/)
- W3C WAI, Involving Users in Evaluating Web Accessibility: [https://www.w3.org/WAI/test-evaluate/involving-users/](https://www.w3.org/WAI/test-evaluate/involving-users/)
- Accessibility.build, Accessibility testing tools benchmark: [/research/accessibility-testing-tools-benchmark](https://accessibility.build/research/accessibility-testing-tools-benchmark)
