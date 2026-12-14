import Link from "next/link"
import { GuideShell, GuideTable, GuideCode, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"
import { AUTOMATED_COVERAGE } from "@/lib/data/site-facts"
import { servicePricing } from "@/lib/service-pricing"

// Researched 14 December 2026 against WCAG-EM 2.0 (W3C Group Note, 23 July 2026), WCAG 2.2 and
// the W3C report template. Recheck when WCAG-EM or the W3C report template changes. Our own
// package names, prices and add-ons are read from lib/service-pricing.ts so they cannot drift.

const route = "/guides/accessibility-audit-report"
const title = "What a Good Accessibility Audit Report Contains"
const description =
  "What an accessibility audit report needs, what is optional and what is padding: scope, sample, findings, severity and retests, with a worked example."
const datePublished = "2026-12-14"

const audits = servicePricing.audits
const tier = (slug: string) => {
  const found = audits.tiers.find((t) => t.slug === slug)
  if (!found) throw new Error(`Unknown audit tier: ${slug}`)
  return { name: found.name, price: `$${found.price.toLocaleString("en-US")}` }
}
const essential = tier("essential-audit")
const product = tier("product-audit")
const complex = tier("complex-product-audit")
const statementAddOn = audits.addOns.find((a) => a.name.startsWith("Accessibility statement"))

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "accessibility audit report",
    "wcag audit report",
    "accessibility audit report example",
    "accessibility audit report template",
    "what is in an accessibility audit",
    "accessibility audit deliverables",
    "accessibility audit findings",
    "accessibility issue severity",
  ],
})

const faqs: FaqItem[] = [
  {
    question: "How long should an accessibility audit report be?",
    answer:
      "Long enough to hold the findings and no longer. The summary fits on one or two pages. The findings for a small site are usually a few dozen rows in a spreadsheet. Length is not a sign of quality: a 200-page export of automated results is harder to work from than a 30-row register written by a person.",
  },
  {
    question: "Can an audit report say our website is compliant?",
    answer:
      "It can say whether the pages and journeys that were tested met the standard. It cannot prove the whole site conforms, because the W3C's evaluation method says a conformance claim cannot rest on a sample. Whether you comply with a particular law is a legal judgement, which your lawyer makes with the report in hand.",
  },
  {
    question: "Should we publish our audit report?",
    answer:
      "Usually not. Reports often contain internal addresses, test accounts and code. Publish an accessibility statement instead and keep the report as your evidence. The W3C's method notes that the report itself does not need to be public.",
  },
  {
    question: "What if we disagree with a finding?",
    answer:
      "Ask for the steps to reproduce and the evidence, and go through it together. A good auditor will explain the finding or withdraw it. If you decide not to fix something, mark it as won't fix with the reason, so the decision is on record.",
  },
  {
    question: "Do we need a VPAT as well as the audit report?",
    answer:
      "Only if customers or a procurement team ask for one. A VPAT, once filled in, is an Accessibility Conformance Report: a per-criterion summary written for buyers. It should be written from audit evidence, not instead of it.",
  },
  {
    question: "Is the W3C report template enough?",
    answer:
      "It is a good free starting point for the summary, scope and method. For the findings, most teams also need a spreadsheet or tracker with the fields this guide lists, because that is what developers work from day to day.",
  },
]

const sections = [
  { id: "short-answer", title: "Short answer" },
  { id: "every-part-and-whether-you-need-it", title: "Every part, and whether you need it" },
  { id: "the-summary", title: "The summary" },
  { id: "scope-sample-and-standard", title: "Scope, sample and standard" },
  { id: "method-and-test-setup", title: "Method and test setup" },
  { id: "how-each-finding-should-be-written", title: "How each finding should be written" },
  { id: "how-severity-should-work", title: "How severity should work" },
  { id: "parts-that-depend-on-why-you-are-auditing", title: "Parts that depend on why you are auditing" },
  { id: "signs-a-report-is-a-scan-with-a-cover-page", title: "Signs a report is a scan with a cover page" },
  { id: "what-we-put-in-ours-and-why", title: "What we put in ours, and why" },
]

const exampleCode = `<!-- Now -->
<button class="card__basket">
  <svg viewBox="0 0 24 24"><path d="..." /></svg>
</button>

<!-- Suggested -->
<button class="card__basket" aria-label="Add Trail Runner 2 to basket">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="..." /></svg>
</button>`

export default function AccessibilityAuditReportPage() {
  return (
    <GuideShell
      route={route}
      crumb="Accessibility audit report"
      badge="Audits"
      title={title}
      h1="What a good accessibility audit report looks like"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="accessibility audit report findings severity sample wcag-em method retest vpat acr accessibility statement remediation"
      nextStep={{
        body: "Paste the address of a live page to see what an automated scan finds on it. Then compare the result with the list above: everything a scan cannot report is what a manual audit adds.",
        link: {
          label: `Fixed-price WCAG 2.2 AA audits from ${essential.price}`,
          href: "/services/accessibility-audits",
          description: "Each package lists its sample size, what the report contains and how many retests are included.",
        },
      }}
      intro={
        <p>
          A good audit report lets your developers fix problems without calling the auditor, and lets you
          show later exactly what was tested and when. That takes fewer parts than most reports contain. This
          guide goes through each part: what it is, why it is there, and whether you actually need it. It
          applies to any audit, whoever does it, ours included.
        </p>
      }
    >
      <h2 id="short-answer">Short answer</h2>
      <p>
        Every report needs five things: what was tested (the scope and the sample), how it was tested, the
        findings, a summary a non-specialist can read, and a date. Each finding needs a location, the WCAG
        criterion it fails, a severity, what it does to a user, steps to reproduce it, evidence, and a
        direction for the fix.
      </p>
      <p>
        Most of the rest depends on why you commissioned the audit. A result for every WCAG criterion matters
        if you will fill in a VPAT. A draft accessibility statement matters if you are required to publish
        one. A score, a certificate or a badge you never need.
      </p>
      <p>
        This is not only our view. The W3C’s evaluation method,{" "}
        <a href="https://www.w3.org/TR/wcag-em-2/" rel="noopener">
          WCAG-EM 2.0
        </a>{" "}
        (a Group Note published on 23 July 2026), requires a report to record the scope, the sample and the
        outcomes of testing. It marks an evaluation statement, an aggregated score and machine-readable output
        as optional.
      </p>

      <h2 id="every-part-and-whether-you-need-it">Every part, and whether you need it</h2>
      <GuideTable caption="Parts of an accessibility audit report and whether you need them">
        <thead>
          <tr>
            <th scope="col">Part</th>
            <th scope="col">Do you need it?</th>
            <th scope="col">Why</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Summary</td>
            <td>Always</td>
            <td>The people who approve budgets will not read 60 findings. One page on what is broken and what to fix first is what gets the work funded.</td>
          </tr>
          <tr>
            <td>Scope, sample and standard</td>
            <td>Always</td>
            <td>A list of problems means little without knowing what was looked at. “No issues on checkout” is worthless if checkout was never tested.</td>
          </tr>
          <tr>
            <td>Method and test setup</td>
            <td>Always, kept short</td>
            <td>It lets someone else repeat the test, and shows what was not covered. No mobile testing means no mobile findings.</td>
          </tr>
          <tr>
            <td>Findings</td>
            <td>Always</td>
            <td>This is the work you paid for.</td>
          </tr>
          <tr>
            <td>Priorities</td>
            <td>Yes, in a simple form</td>
            <td>An order to fix things in. A column in a spreadsheet does the job; a project plan adds little.</td>
          </tr>
          <tr>
            <td>Retest results</td>
            <td>Yes, once you have fixed things</td>
            <td>Dated proof that the fixes worked. You will want it for a statement, a customer or a complaint.</td>
          </tr>
          <tr>
            <td>A result for every WCAG criterion</td>
            <td>Depends</td>
            <td>Needed if you will fill in a VPAT or report conformance criterion by criterion. A team that only wants to fix its site can do without.</td>
          </tr>
          <tr>
            <td>Every instance of every issue</td>
            <td>Rarely</td>
            <td>An example plus a list of where else the issue appears is usually enough. A full instance list is an extra you ask for.</td>
          </tr>
          <tr>
            <td>Code for every fix</td>
            <td>Rarely</td>
            <td>Every finding needs a direction. Code helps most for custom components, and little for a missing alt attribute.</td>
          </tr>
          <tr>
            <td>Draft accessibility statement</td>
            <td>Depends</td>
            <td>UK and EU public bodies must publish one, and the European Accessibility Act requires covered services to publish similar information. Otherwise optional.</td>
          </tr>
          <tr>
            <td>VPAT or ACR</td>
            <td>Only if asked</td>
            <td>A separate document for buyers and procurement teams, written from the audit evidence.</td>
          </tr>
          <tr>
            <td>Automated scan export</td>
            <td>Optional appendix</td>
            <td>Handy for developers. It is not the report.</td>
          </tr>
          <tr>
            <td>Score or percentage</td>
            <td>No</td>
            <td>The W3C says aggregated scores can be misleading, and WCAG itself has no rating scheme.</td>
          </tr>
          <tr>
            <td>Certificate or seal</td>
            <td>Never</td>
            <td>No organisation certifies WCAG conformance, and a sample cannot prove that a whole site conforms.</td>
          </tr>
        </tbody>
      </GuideTable>
      <p>
        If you want a skeleton for the document itself, the W3C publishes a free{" "}
        <a href="https://www.w3.org/WAI/test-evaluate/report-template/" rel="noopener">
          template for accessibility evaluation reports
        </a>{" "}
        with eight sections, from the executive summary to appendices, and a{" "}
        <a href="https://www.w3.org/WAI/eval/report-tool/" rel="noopener">
          report tool
        </a>{" "}
        that follows WCAG-EM step by step.
      </p>

      <h2 id="the-summary">The summary</h2>
      <p>One or two pages, written for someone who will never open the findings. It should say:</p>
      <ul>
        <li>
          What users cannot do today, in plain words. For example: “Keyboard users cannot finish checkout,
          because focus is lost after the delivery step.”
        </li>
        <li>The three to five problems that matter most, and why.</li>
        <li>What was covered and what was not.</li>
        <li>What to do first.</li>
      </ul>
      <p>
        What it should not do is give the whole site a verdict. WCAG-EM is plain about this: a WCAG
        conformance claim cannot be made for a whole website from a sample, because pages nobody tested can
        still fail. A summary can say that the sampled pages and journeys met WCAG 2.2 AA, or list the
        criteria that failed. It cannot honestly say “the site is compliant”. Whether you comply with a law is
        a legal question in any case, not a test result.
      </p>

      <h2 id="scope-sample-and-standard">Scope, sample and standard</h2>
      <p>This section answers one question: what exactly did you look at? It should name:</p>
      <ul>
        <li>
          <strong>The standard and level.</strong> Usually WCAG 2.2 Level AA, plus EN 301 549 or Section 508
          if they apply to you.
        </li>
        <li>
          <strong>What was in scope and what was not.</strong> The site or app, logged-in areas, PDFs, and
          third-party tools such as a chat widget or a payment form. Anything left out should be listed with
          the reason.
        </li>
        <li>
          <strong>The sample.</strong> Every page or screen tested, by address or screen name, grouped by the
          template it stands for, plus the user journeys tested from start to finish.
        </li>
        <li>
          <strong>Where and when.</strong> Live site or staging, the dates, and a build or release number if
          you have one. Sites change, and a finding is only true for the version that was tested.
        </li>
      </ul>
      <p>
        <strong>The sample is where realism matters most.</strong> Nobody tests every page of a large site,
        and nobody needs to. A site built from eight templates is mostly eight designs repeated with different
        content. WCAG-EM builds a structured sample: each kind of page, each important function and each
        complete process, such as checkout. It then adds randomly chosen pages, 10% of the structured sample on
        top, to check that the structured picks were representative. If the random pages turn up new kinds of
        problems, the sample was too small and grows. Our post on{" "}
        <Link href="/blog/accessibility-audit-representative-sample">choosing a representative sample</Link>{" "}
        works through an example.
      </p>
      <p>
        Journeys have to be tested as a whole. A checkout can pass page by page and still fail when focus is
        lost between steps, or when an error appears on the last step and nobody hears it.
      </p>

      <h2 id="method-and-test-setup">Method and test setup</h2>
      <p>Keep it short, but it has to be there. It should say:</p>
      <ul>
        <li>Which automated tool was used, and that it was a first pass rather than the test.</li>
        <li>
          Which browsers and assistive technologies were used. WCAG-EM calls this the accessibility support
          baseline and says it should be agreed with you before testing starts.
        </li>
        <li>
          Which checks were done by hand: keyboard, screen reader, zoom and reflow, text spacing, forms and
          error messages, mobile.
        </li>
        <li>Who tested. WCAG-EM lists the evaluator’s name among the things a report must include.</li>
        <li>Whether people with disabilities took part.</li>
      </ul>
      <p>
        <strong>What is realistic for assistive technology.</strong> For a typical website, one or two desktop
        screen reader and browser pairs, such as NVDA or JAWS with Chrome on Windows, plus VoiceOver with
        Safari on an iPhone if many of your visitors use phones. Nobody tests every combination, and a report
        that claims to has probably tested none of them properly. Our{" "}
        <Link href="/guides/screen-reader-testing">screen reader testing guide</Link> covers which pairs to
        choose.
      </p>
      <p>
        <strong>Users with disabilities.</strong> The W3C strongly recommends{" "}
        <a href="https://www.w3.org/WAI/test-evaluate/involving-users/" rel="noopener">
          involving disabled people in evaluation
        </a>{" "}
        but does not require it, and most audits are expert reviews. That is fine, as long as the report says
        so. If a report says “tested by users with disabilities”, it should say who, how many, and what they
        did.
      </p>

      <h2 id="how-each-finding-should-be-written">How each finding should be written</h2>
      <p>Two rules shape the findings more than anything else.</p>
      <p>
        <strong>Group by issue, not by page.</strong> If the same unlabelled icon button sits in a product card
        on 40 pages, that is one finding with a list of where it appears, not 40 rows. Your developer fixes the
        component once and all 40 are gone. WCAG-EM asks for at least one example of every criterion that
        fails, and calls it good practice to point out issues that repeat.
      </p>
      <p>
        <strong>Write it for the person who will fix it.</strong> They were not there when it was found.
        Everything they need to see the problem, understand it and fix it belongs in the finding. WCAG-EM
        makes the same point: clear descriptions, steps to reproduce, severity, and screenshots or videos help
        teams fix issues faster.
      </p>
      <GuideTable caption="The fields in a finding and why each one is there">
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">What it holds</th>
            <th scope="col">Why it is there</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>ID</td>
            <td>A short reference such as F-012</td>
            <td>So tickets, emails and the retest can point at it.</td>
          </tr>
          <tr>
            <td>Title</td>
            <td>The problem in plain words</td>
            <td>It is what people read when they scan the list.</td>
          </tr>
          <tr>
            <td>Where</td>
            <td>Page addresses, the template and the component</td>
            <td>So it can be found, and fixed at the source rather than page by page.</td>
          </tr>
          <tr>
            <td>WCAG criterion</td>
            <td>Number, name and level, such as 4.1.2 Name, Role, Value (Level A)</td>
            <td>It ties the finding to the standard, and later to your VPAT or statement.</td>
          </tr>
          <tr>
            <td>Severity</td>
            <td>A level from a scale the report defines</td>
            <td>So the team knows what to fix first.</td>
          </tr>
          <tr>
            <td>Who is affected</td>
            <td>Which users, and what happens to them</td>
            <td>It turns a rule into a reason, and helps people judge priority.</td>
          </tr>
          <tr>
            <td>Steps to reproduce</td>
            <td>Assistive technology, browser, the steps, what happened and what should have happened</td>
            <td>So the developer sees it for themselves, and the retest checks the same thing.</td>
          </tr>
          <tr>
            <td>Evidence</td>
            <td>A screenshot, a code snippet, or a short video for things that move</td>
            <td>A finding without evidence turns into an argument.</td>
          </tr>
          <tr>
            <td>How to fix</td>
            <td>A direction always, code where it helps</td>
            <td>So the fix matches the actual problem.</td>
          </tr>
          <tr>
            <td>Status</td>
            <td>Open, fixed, partly fixed or won’t fix, with a date</td>
            <td>Filled in at the retest. It becomes your record.</td>
          </tr>
        </tbody>
      </GuideTable>

      <h3 id="a-finding-written-badly">A finding written badly</h3>
      <blockquote>
        <p>Buttons missing labels. WCAG 4.1.2. High. Fix: add ARIA labels.</p>
      </blockquote>
      <p>
        Nothing in it is wrong, but nobody can act on it. Which buttons, on which pages? What happens to a
        user? Is “High” worse than a broken checkout or not? And “add ARIA labels” may be the wrong fix: a
        button with visible text needs no ARIA at all.
      </p>

      <h3 id="the-same-finding-written-well">The same finding written well</h3>
      <div className="not-prose my-6 rounded-lg border border-slate-200 p-5 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:text-slate-300">
        <p className="mb-4 font-semibold text-slate-900 dark:text-white">
          Example finding from a fictional outdoor clothing shop
        </p>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
          <dt className="font-semibold text-slate-900 dark:text-white">ID</dt>
          <dd>F-012</dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Title</dt>
          <dd>Basket buttons on product cards have no accessible name</dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Where</dt>
          <dd>
            Product card component. Seen on 14 of the sampled pages, including /shop/boots, the search results
            page and the Bestsellers row on the home page.
          </dd>
          <dt className="font-semibold text-slate-900 dark:text-white">WCAG criterion</dt>
          <dd>4.1.2 Name, Role, Value (Level A)</dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Severity</dt>
          <dd>Serious</dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Who is affected</dt>
          <dd>
            Screen reader users hear “button” and nothing else, so they cannot tell what it does or which
            product it adds. Voice control users cannot say its name to press it.
          </dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Steps to reproduce</dt>
          <dd>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Open /shop/boots in Chrome on Windows with NVDA running.</li>
              <li>Press Tab until focus reaches the basket icon on the first product card.</li>
              <li>NVDA announces “button” with no name. It should announce “Add Trail Runner 2 to basket, button”.</li>
            </ol>
          </dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Evidence</dt>
          <dd>A screenshot of the focused card, and the code below.</dd>
          <dt className="font-semibold text-slate-900 dark:text-white">How to fix</dt>
          <dd>
            Give the button a name that includes the product, and hide the icon from assistive technology.
            Visible text is better still if the design allows it.
          </dd>
          <dt className="font-semibold text-slate-900 dark:text-white">Status</dt>
          <dd>Open</dd>
        </dl>
      </div>
      <GuideCode label="Current and suggested code for finding F-012">{exampleCode}</GuideCode>
      <p>
        <strong>Why Serious and not Critical:</strong> every product page has its own labelled Add to basket
        button, so a screen reader user can still buy, only more slowly. If the card button were the only way
        to add items, this would be Critical. That reasoning, written down, is what separates a judgement from
        a guess.
      </p>

      <h2 id="how-severity-should-work">How severity should work</h2>
      <p>
        WCAG does not rank failures. Level A and Level AA say which criteria a conformance level includes, not
        how bad a failure is: a Level AA failure can block a purchase, while a Level A failure can be a small
        nuisance. So every report has to define its own scale and say what each level means.
      </p>
      <p>
        Most reports use four levels, as our{" "}
        <Link href="/guides/accessibility-rfp-clauses">accessibility clauses for an RFP</Link> do. The names
        vary between providers (some say High, Medium and Low instead), but the meanings should look like
        this:
      </p>
      <ul>
        <li>
          <strong>Critical:</strong> stops a keyboard or assistive technology user from completing a core
          task.
        </li>
        <li>
          <strong>Serious:</strong> makes a core task very hard, or blocks a secondary one.
        </li>
        <li>
          <strong>Moderate:</strong> causes difficulty, but there is a workaround.
        </li>
        <li>
          <strong>Minor:</strong> fails the standard with little effect on completing tasks.
        </li>
      </ul>
      <p>
        Severity depends on where the problem is. Missing form labels on checkout can be Critical, while the
        same failure on a newsletter box in the footer may be Moderate. Two things suggest severity was not
        really judged: almost everything rated high, or severity copied straight from an automated tool. A
        tool’s impact rating describes the rule it checks. It does not know which page is your checkout.
      </p>

      <h2 id="parts-that-depend-on-why-you-are-auditing">Parts that depend on why you are auditing</h2>
      <ul>
        <li>
          <strong>A result for every criterion.</strong> A table marking each WCAG criterion as passed, failed
          or not applicable across the sample. You need it to fill in a{" "}
          <Link href="/guides/vpat-accessibility-conformance-report">VPAT or ACR</Link>, and it shows coverage
          at a glance. A team fixing its own site can work from the findings alone.
        </li>
        <li>
          <strong>Every instance.</strong> Worth asking for if pages are built by hand rather than from shared
          components, because then each instance is a separate fix. WCAG-EM treats it as an extra to agree at
          the start, not a default.
        </li>
        <li>
          <strong>Code fixes.</strong> Ask for code on custom widgets: menus, dialogs, date pickers,
          carousels. For content problems, such as missing alt text or vague link text, a clear direction is
          enough.
        </li>
        <li>
          <strong>A draft accessibility statement.</strong> Required if you are a UK or EU public body, and
          useful if the European Accessibility Act covers you. Otherwise optional. Our guide to{" "}
          <Link href="/guides/how-to-write-an-accessibility-statement">writing an accessibility statement</Link>{" "}
          explains the rules.
        </li>
        <li>
          <strong>A VPAT or ACR.</strong> Only if a customer, a tender or a procurement team asks for one. It is
          built from the audit, not a replacement for it.
        </li>
        <li>
          <strong>The format.</strong> A PDF is fine for reading. Ask for the findings as a spreadsheet or CSV
          as well, so they import into Jira, Linear or GitHub Issues: nobody fixes 60 issues from a PDF.
          WCAG-EM mentions a machine-readable format called EARL; in practice a spreadsheet does the job.
        </li>
      </ul>

      <h2 id="signs-a-report-is-a-scan-with-a-cover-page">Signs a report is a scan with a cover page</h2>
      <p>
        An automated scan is useful and cheap, but it is a different product from an audit. In our{" "}
        <Link href={AUTOMATED_COVERAGE.benchmarkRoute}>benchmark of four automated checkers</Link>, each found
        only {AUTOMATED_COVERAGE.benchmarkRange} of the {AUTOMATED_COVERAGE.benchmarkSeededDefects} defects we
        planted on one page. Signs you have been sold a scan as an audit:
      </p>
      <ul>
        <li>
          Findings only of the kinds tools catch: contrast, missing alt text, missing labels, ARIA attributes.
          Nothing about keyboard order, focus, or what a screen reader says.
        </li>
        <li>Thousands of rows, one per instance, with no grouping.</li>
        <li>No list of pages tested, only “we scanned 500 pages”.</li>
        <li>No steps to reproduce with a screen reader, and no named tester.</li>
        <li>Severity that matches the tool’s impact labels exactly.</li>
        <li>A percentage score or a “compliance grade”.</li>
        <li>A certificate, seal or badge to put on your site.</li>
        <li>A whole site “fully audited” in a day or two.</li>
      </ul>
      <p>
        Our guide to{" "}
        <Link href="/guides/automated-vs-manual-accessibility-testing">automated and manual testing</Link>{" "}
        explains what each kind of testing finds. If you are still choosing who to hire, read{" "}
        <Link href="/guides/what-to-expect-accessibility-audit">what to expect from an accessibility audit</Link>{" "}
        first.
      </p>

      <h2 id="what-we-put-in-ours-and-why">What we put in ours, and why</h2>
      <p>This is our site, so here is how our own audits measure up against this guide. Hold us to it.</p>
      <ul>
        <li>
          <strong>Every package:</strong> a sample agreed before testing starts, automated and manual testing
          with keyboard and screen readers, a severity-ranked issue register with evidence, a session to go
          through the findings, and at least one retest.
        </li>
        <li>
          <strong>
            {essential.name} ({essential.price}):
          </strong>{" "}
          stops there on purpose. A small site with one key journey needs a register its developer can work
          through, not an executive pack nobody reads.
        </li>
        <li>
          <strong>
            {product.name} ({product.price}):
          </strong>{" "}
          adds an executive brief and a prioritised backlog with code guidance, because several teams and a
          manager will read it.
        </li>
        <li>
          <strong>
            {complex.name} ({complex.price}):
          </strong>{" "}
          adds a procurement-ready evidence package and a planning workshop, because regulated and enterprise
          buyers usually have to show their evidence to someone else.
        </li>
        {statementAddOn ? (
          <li>
            <strong>Add-on:</strong> a draft accessibility statement ({statementAddOn.price}), because not
            everyone needs one.
          </li>
        ) : null}
        <li>
          <strong>Never:</strong> scores, certificates, badges or an overlay.
        </li>
      </ul>
      <p>
        You can see what our findings look like before you buy: our{" "}
        <Link href="/sample-audit-report">sample audit report</Link> is public, built on a fictional product.
        The full list for each package, including sample sizes and retest windows, is on our{" "}
        <Link href="/services/accessibility-audits">audit services page</Link>. Our{" "}
        <Link href="/guides/accessibility-audit-cost">audit cost guide</Link> shows what other providers charge.
      </p>

      <h2 id="sources">Sources</h2>
      <ul>
        <li>
          W3C, WCAG Evaluation Methodology (WCAG-EM) 2.0, Group Note 23 July 2026. Step 1.3 (support
          baseline), Steps 3.1 to 3.3 (sampling), Step 5 (reporting) and “Relation to WCAG 2 conformance
          claims”:{" "}
          <a href="https://www.w3.org/TR/wcag-em-2/" rel="noopener" className="break-all">
            https://www.w3.org/TR/wcag-em-2/
          </a>
        </li>
        <li>
          W3C, Web Content Accessibility Guidelines (WCAG) 2.2:{" "}
          <a href="https://www.w3.org/TR/WCAG22/" rel="noopener" className="break-all">
            https://www.w3.org/TR/WCAG22/
          </a>
        </li>
        <li>
          W3C WAI, Template for Accessibility Evaluation Reports:{" "}
          <a href="https://www.w3.org/WAI/test-evaluate/report-template/" rel="noopener" className="break-all">
            https://www.w3.org/WAI/test-evaluate/report-template/
          </a>
        </li>
        <li>
          W3C WAI, WCAG-EM Report Tool:{" "}
          <a href="https://www.w3.org/WAI/eval/report-tool/" rel="noopener" className="break-all">
            https://www.w3.org/WAI/eval/report-tool/
          </a>
        </li>
        <li>
          W3C WAI, Involving Users in Evaluating Web Accessibility:{" "}
          <a href="https://www.w3.org/WAI/test-evaluate/involving-users/" rel="noopener" className="break-all">
            https://www.w3.org/WAI/test-evaluate/involving-users/
          </a>
        </li>
        <li>
          Accessibility.build, {AUTOMATED_COVERAGE.benchmarkLabel}:{" "}
          <Link href={AUTOMATED_COVERAGE.benchmarkRoute}>{AUTOMATED_COVERAGE.benchmarkRoute}</Link>
        </li>
      </ul>
    </GuideShell>
  )
}
