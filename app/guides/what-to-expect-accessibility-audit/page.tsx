import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"
import { AUDIT_MARKET_PRICE } from "@/lib/data/site-facts"
import { servicePricing } from "@/lib/service-pricing"

// Researched 14 December 2026 against WCAG-EM 2.0 (W3C Group Note, 23 July 2026) and WCAG 2.2.
// Recheck when WCAG-EM changes. Our own package scopes, timelines and prices are read from
// lib/service-pricing.ts so they cannot drift from the services page.

const route = "/guides/what-to-expect-accessibility-audit"
const title = "What to Expect From an Accessibility Audit"
const description =
  "An accessibility audit from first call to retest: scoping, access, testing, report, fixing and retest. What you provide, how long it takes, what to skip."
const datePublished = "2026-12-14"

const audits = servicePricing.audits
const tiers = audits.tiers.map((t) => ({
  name: t.name,
  price: `$${t.price.toLocaleString("en-US")}`,
  scope: t.scope.slice(0, 2).join(" and ").toLowerCase(),
  timeline: t.timeline.replace(/(\d)-(\d)/g, "$1 to $2"),
}))

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "what to expect from an accessibility audit",
    "accessibility audit process",
    "how long does an accessibility audit take",
    "accessibility audit scope",
    "accessibility audit retest",
    "preparing for an accessibility audit",
    "accessibility audit red flags",
    "hiring an accessibility auditor",
  ],
})

const faqs: FaqItem[] = [
  {
    question: "How much does an accessibility audit cost?",
    answer: `${AUDIT_MARKET_PRICE.sentence} The number of templates, journeys and user roles drives the price far more than the number of pages. Our audit cost guide lists who publishes which price.`,
  },
  {
    question: "Should we fix the obvious problems before the audit?",
    answer:
      "If you have a week or two, yes. Run a free automated checker and fix what it finds, such as missing alt text, unlabelled form fields and low contrast. You then pay an expert to find the harder problems rather than to write down ones a tool could have caught. Do not hold the audit back for months chasing a clean scan, though.",
  },
  {
    question: "Can our own developers do the audit?",
    answer:
      "They can, and they should check their own work as they build. An independent audit is worth paying for when you need evidence that a customer, a regulator or a court will accept, or when you do not want the people who built the site marking their own work. Our guide on how to audit a website covers doing it in house.",
  },
  {
    question: "Do we need to stop releasing during the audit?",
    answer:
      "No. Tell the auditor when releases are planned, and note the version tested. A release in the middle of testing can make some findings out of date, so it helps to know which build each finding was seen on.",
  },
  {
    question: "Will the auditor fix the problems?",
    answer:
      "Usually not as part of the audit. Most audits include answering your team's questions about the findings. Hands-on fixing, if the auditor offers it, is normally a separate piece of work.",
  },
  {
    question: "How often should we have an audit?",
    answer:
      "After a redesign or rebuild, before a tender that asks for recent evidence, and roughly once a year if you release often. A small site that rarely changes can go longer between full audits, with spot checks on new templates and content in between.",
  },
]

const sections = [
  { id: "short-answer", title: "Short answer" },
  { id: "the-six-stages-at-a-glance", title: "The six stages at a glance" },
  { id: "stage-1-scoping", title: "Stage 1: Scoping" },
  { id: "stage-2-access", title: "Stage 2: Access" },
  { id: "stage-3-testing", title: "Stage 3: Testing" },
  { id: "how-long-it-takes", title: "How long it takes" },
  { id: "stage-4-the-report-and-walkthrough", title: "Stage 4: The report and walkthrough" },
  { id: "stage-5-fixing", title: "Stage 5: Fixing" },
  { id: "stage-6-the-retest", title: "Stage 6: The retest" },
  { id: "after-the-audit", title: "After the audit" },
  { id: "what-you-can-skip", title: "What you can skip" },
  { id: "red-flags-before-you-sign", title: "Red flags before you sign" },
]

export default function WhatToExpectAccessibilityAuditPage() {
  return (
    <GuideShell
      route={route}
      crumb="What to expect from an audit"
      badge="Audits"
      title={title}
      h1="What an accessibility audit looks like, from first call to retest"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="accessibility audit process scope sample retest remediation hiring auditor wcag-em timeline red flags statement"
      nextStep={{
        body: "Before you book anyone, paste the address of a live page to see what an automated scan finds. Fixing those first means an auditor spends their time on the problems a tool cannot see.",
        link: {
          label: `Fixed-price WCAG 2.2 AA audits from ${tiers[0].price}`,
          href: "/services/accessibility-audits",
          description: "Each package states its sample, timeline, report contents and retests before you pay.",
        },
      }}
      intro={
        <p>
          An audit is a few weeks of work in clear stages. Knowing them helps you prepare, spot a weak
          supplier, and avoid paying for things you do not need. This guide follows an audit from the first
          call to the retest. It applies whoever you hire, us included, and it is honest about the parts you
          can skip.
        </p>
      }
    >
      <h2 id="short-answer">Short answer</h2>
      <p>
        A proper audit has six stages: scoping, access, testing, the report and a walkthrough, fixing, and a
        retest. Testing takes one to five weeks depending on how many templates, journeys and user roles are
        in scope. Fixing is your part, and it usually takes longer than the testing.
      </p>
      <p>
        You do not need every page tested, every screen reader, Level AAA, a certificate or a score. You do
        need an agreed sample, manual testing with a keyboard and a screen reader, findings your developers can
        act on, and a retest that proves the fixes worked.
      </p>

      <h2 id="the-six-stages-at-a-glance">The six stages at a glance</h2>
      <GuideTable caption="The six stages of an accessibility audit">
        <thead>
          <tr>
            <th scope="col">Stage</th>
            <th scope="col">What happens</th>
            <th scope="col">What you do</th>
            <th scope="col">Typical time</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1. Scoping</td>
            <td>You agree the reason, the standard, the sample and what you will get</td>
            <td>Answer questions, list your templates and key journeys</td>
            <td>A call and a written quote</td>
          </tr>
          <tr>
            <td>2. Access</td>
            <td>The auditor gets into everything in the sample</td>
            <td>Set up test accounts, staging access and test payments</td>
            <td>A few days. Most delays start here.</td>
          </tr>
          <tr>
            <td>3. Testing</td>
            <td>An automated first pass, then manual, keyboard and screen reader testing</td>
            <td>Answer the odd question and mention any releases</td>
            <td>One to five weeks, by size</td>
          </tr>
          <tr>
            <td>4. Report and walkthrough</td>
            <td>The findings are delivered and explained</td>
            <td>Bring the people who will fix things to the call</td>
            <td>A call of 30 to 60 minutes</td>
          </tr>
          <tr>
            <td>5. Fixing</td>
            <td>Your team fixes the findings</td>
            <td>Most of the effort in the whole process</td>
            <td>Weeks for a small site, months for a large product</td>
          </tr>
          <tr>
            <td>6. Retest</td>
            <td>The auditor checks each fixed finding</td>
            <td>Ask for it once a batch of fixes is live</td>
            <td>A few days</td>
          </tr>
        </tbody>
      </GuideTable>

      <h2 id="stage-1-scoping">Stage 1: Scoping</h2>
      <p>
        A good auditor asks questions before quoting. If nobody asks, the price is a guess and so is the
        sample. These are the questions to expect, and why each one matters.
      </p>
      <GuideTable caption="Scoping questions and why the auditor asks them">
        <thead>
          <tr>
            <th scope="col">Question</th>
            <th scope="col">Why it matters</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Why are you having this done?</td>
            <td>
              It decides the deliverables. A demand letter needs dated evidence quickly. A tender needs a
              conformance report. A redesign needs findings before launch, while they are cheap to fix.
            </td>
          </tr>
          <tr>
            <td>Which standard?</td>
            <td>
              Usually WCAG 2.2 Level AA. EN 301 549 for EU public bodies and many European Accessibility Act
              cases, Section 508 for US federal work. Our{" "}
              <Link href="/guides/accessibility-rfp-clauses">RFP clauses guide</Link> has a table by country.
            </td>
          </tr>
          <tr>
            <td>Which templates and journeys?</td>
            <td>
              These become the sample: the home page, listing and detail pages, search, sign-in, checkout,
              forms and account pages.
            </td>
          </tr>
          <tr>
            <td>Are there logged-in areas or user roles?</td>
            <td>Each role that sees different screens needs its own test account, and adds testing time.</td>
          </tr>
          <tr>
            <td>Which third-party tools are on the site?</td>
            <td>
              Chat widgets, payment forms, booking tools, maps and cookie banners. Your users meet them, so they
              count, even when only the vendor can fix them.
            </td>
          </tr>
          <tr>
            <td>Are documents, video or apps included?</td>
            <td>PDFs, video and native apps are usually scoped and priced separately from web pages.</td>
          </tr>
          <tr>
            <td>Staging or live?</td>
            <td>Test what users will get: staging if a launch is close, otherwise the live site.</td>
          </tr>
          <tr>
            <td>When do you need it, and who will read it?</td>
            <td>Developers need a findings register. A board needs a one-page summary.</td>
          </tr>
        </tbody>
      </GuideTable>
      <p>
        <strong>The sample is smaller than people expect.</strong> Auditors test kinds of pages, not every
        page. A site built from a handful of templates is tested through those templates, its key journeys
        from start to finish, and a few randomly chosen pages to check nothing was missed. The W3C’s method,
        WCAG-EM 2.0, adds random pages equal to 10% of the chosen sample for exactly that reason. For most
        sites that means tens of pages or screens, not hundreds. Our guide to{" "}
        <Link href="/guides/accessibility-audit-report#scope-sample-and-standard">what a report contains</Link>{" "}
        explains how the sample should be written down.
      </p>
      <p>
        <strong>What the quote should state:</strong> the standard, the sample (named templates and journeys),
        the testing methods and assistive technologies, what the report contains, how many retests are
        included and within what period, and the price, including what would change it. A quote that only says
        “WCAG audit, 50 pages” leaves all of that open.
      </p>

      <h2 id="stage-2-access">Stage 2: Access</h2>
      <p>
        Most delays happen here, not in testing. The auditor cannot start until they can reach everything in
        the sample. Have these ready:
      </p>
      <ul>
        <li>
          <strong>Test accounts</strong> for each role in scope. Never a real customer’s account, and never
          your own admin login.
        </li>
        <li>
          <strong>Staging access</strong>, if that is what is being tested, with passwords shared through a
          password manager or a one-time link rather than plain email.
        </li>
        <li>
          <strong>Test payments</strong>, so checkout can be finished without real money changing hands.
        </li>
        <li>
          <strong>Realistic test data</strong>: an order to view, a basket with items, a form with saved
          answers. Empty states hide problems.
        </li>
        <li>
          <strong>One named contact</strong> who can answer questions within a day.
        </li>
        <li>
          <strong>Your release dates.</strong> You do not need to freeze changes, but a release in the middle
          of testing can make some findings out of date, so the auditor should know.
        </li>
      </ul>

      <h2 id="stage-3-testing">Stage 3: Testing</h2>
      <p>A real audit covers more than a scan. Across the sample, expect:</p>
      <ul>
        <li>An automated pass, as a first sweep rather than the test.</li>
        <li>A manual check of every WCAG criterion that applies, on every page or screen in the sample.</li>
        <li>Every journey completed with the keyboard alone.</li>
        <li>Screen reader testing with the combinations agreed at scoping.</li>
        <li>Zoom to 200% and 400%, reflow at narrow widths, and increased text spacing.</li>
        <li>Forms tested with wrong and missing input, so error messages get checked too.</li>
        <li>Timeouts, motion, and anything that moves or updates by itself.</li>
        <li>Phone-sized screens and touch, if mobile is in scope.</li>
      </ul>
      <p>
        <strong>Screen readers, realistically.</strong> For most websites, one or two desktop pairs, such as
        NVDA or JAWS with Chrome on Windows, plus VoiceOver with Safari on an iPhone if many visitors use
        phones. WCAG-EM calls this list the accessibility support baseline and asks for it to be agreed with
        you up front. Testing every combination is not normal and not needed.
      </p>
      <p>
        <strong>Ask for blockers early.</strong> If the auditor finds that keyboard users cannot complete
        checkout, you should hear that day, not two weeks later in the report. Ask whether they flag critical
        issues as they go.
      </p>
      <p>
        <strong>Expert audit or user testing?</strong> Most audits are expert reviews. The W3C strongly
        recommends involving disabled people in evaluation but does not require it. For a first audit, fix the
        expert findings first. User testing pays off more once the basics work, because it finds what experts
        miss, such as confusing wording or a process that technically works but wears people out.
      </p>

      <h2 id="how-long-it-takes">How long it takes</h2>
      <p>
        Time depends on the number of templates, journeys, user roles and assistive technology combinations,
        and on whether documents are included. Page count matters much less. As a public reference point, our
        own fixed-price packages run as follows, counted from the day access and the sample are confirmed:
      </p>
      <ul>
        {tiers.map((t) => (
          <li key={t.name}>
            <strong>{t.name}:</strong> {t.scope}, in {t.timeline}.
          </li>
        ))}
      </ul>
      <p>
        Other providers will differ, but if someone offers a full manual audit of a large application in two
        days, they are most likely planning to run a scan.
      </p>

      <h2 id="stage-4-the-report-and-walkthrough">Stage 4: The report and walkthrough</h2>
      <p>
        You get the report, and you should get a call to go through it. Our guide to{" "}
        <Link href="/guides/accessibility-audit-report">what a good audit report contains</Link> covers the
        document itself, part by part.
      </p>
      <p>
        The call matters more than people expect. Findings get misread, severity gets questioned, and
        developers have questions that would otherwise turn into weeks of email. Bring a developer who will do
        the fixing, a designer, whoever owns the content, and someone who can decide priorities. Ask for the
        findings as a spreadsheet or CSV that imports into your issue tracker, not only as a PDF.
      </p>

      <h2 id="stage-5-fixing">Stage 5: Fixing</h2>
      <p>
        This is your team’s work, and it is most of the effort. Fix in this order rather than by page or by
        WCAG number:
      </p>
      <ol>
        <li>
          <strong>Critical and Serious findings on core journeys.</strong> The things that stop people
          signing in, buying, applying or getting help.
        </li>
        <li>
          <strong>Shared components.</strong> Header, navigation, buttons, form fields, dialogs. One fix in a
          component can close dozens of findings at once.
        </li>
        <li>
          <strong>Content.</strong> Alt text, headings, link text and documents go to the people who write
          them, with a short guide so new content does not bring the problems back.
        </li>
        <li>
          <strong>Third-party tools.</strong> Send findings to the vendor and ask for their conformance report.
          If they will not fix them, look for an alternative, or record the gap in your accessibility
          statement.
        </li>
      </ol>
      <p>
        The auditor’s part at this stage is answering questions. Hands-on fixing is usually a separate
        service. Teams that fix in steady batches, a sprint at a time, tend to finish; teams that wait for one
        big push often do not.
      </p>
      <p>
        Not everything has to be fixed. You can decide not to fix a finding, but write down the decision and
        the reason, so it is on record if anyone asks later.
      </p>

      <h2 id="stage-6-the-retest">Stage 6: The retest</h2>
      <p>
        A retest checks each finding from the report again, using the original steps to reproduce, and marks
        it fixed, partly fixed or not fixed, with a date. A good auditor also checks that the fixes did not
        break anything nearby.
      </p>
      <p>
        <strong>What a retest does not do</strong> is test pages or features added since the audit. That needs
        new testing. Ask for the retest once a batch of fixes is live, inside the period your quote allows,
        which is often 30 to 90 days.
      </p>
      <p>
        <strong>Why it matters:</strong> the retest is your dated proof that the problems were fixed. You will
        want it for an accessibility statement, a conformance report, a customer’s questionnaire, or a reply
        to a complaint or{" "}
        <Link href="/guides/ada-demand-letter">demand letter</Link>. A report without a retest only proves
        that problems existed.
      </p>

      <h2 id="after-the-audit">After the audit</h2>
      <ul>
        <li>
          <strong>Publish or update your accessibility statement</strong> from the retested findings. Our{" "}
          <Link href="/guides/how-to-write-an-accessibility-statement">statement guide</Link> covers what the
          UK, EU and EAA rules ask for.
        </li>
        <li>
          <strong>Write a VPAT or ACR</strong> if customers or tenders ask for one, from the same evidence. See
          our <Link href="/guides/vpat-accessibility-conformance-report">VPAT guide</Link>.
        </li>
        <li>
          <strong>Add automated checks to your build</strong> so the common problems do not come back. Our{" "}
          <Link href="/guides/accessibility-testing-ci-cd">CI/CD testing guide</Link> shows how.
        </li>
        <li>
          <strong>Plan the next audit</strong> for after a redesign or rebuild, before a tender that wants
          recent evidence, or roughly yearly if you release often. A small site that rarely changes can go
          longer, with spot checks on new templates in between. Only large, fast-changing products need full
          audits several times a year.
        </li>
      </ul>

      <h2 id="what-you-can-skip">What you can skip</h2>
      <p>Plenty gets sold with audits that most organisations do not need.</p>
      <ul>
        <li>
          <strong>Testing every page.</strong> A representative sample is the standard method, and it is what
          WCAG-EM describes.
        </li>
        <li>
          <strong>Every screen reader and browser.</strong> An agreed baseline of two or three combinations is
          normal.
        </li>
        <li>
          <strong>Level AAA.</strong> WCAG 2.2 itself advises against requiring AAA as a general policy for
          whole sites, because some content cannot meet every AAA criterion.
        </li>
        <li>
          <strong>A certificate, seal or score.</strong> No organisation certifies WCAG conformance, and the
          W3C warns that aggregated scores can mislead.
        </li>
        <li>
          <strong>An overlay or accessibility widget.</strong> It cannot fix problems built into your code. See
          our <Link href="/guides/accessibility-overlays">guide to overlays</Link>.
        </li>
        <li>
          <strong>A legal opinion from the auditor.</strong> Auditors test; lawyers advise. Give the report to
          your lawyer if you need advice.
        </li>
        <li>
          <strong>A VPAT,</strong> unless a customer or tender asks for one.
        </li>
        <li>
          <strong>A full re-audit after fixing.</strong> A retest of the findings is enough until the site
          changes substantially.
        </li>
      </ul>

      <h2 id="red-flags-before-you-sign">Red flags before you sign</h2>
      <ul>
        <li>Nobody asks why you want the audit, or which templates and journeys matter.</li>
        <li>A price per page with no discussion of a sample.</li>
        <li>No named tester, or no screen reader testing in the method.</li>
        <li>A promise of “100% compliance”, protection from lawsuits, or a badge for your site.</li>
        <li>A whole site audited in 48 hours.</li>
        <li>An overlay offered as part of the fix.</li>
        <li>No retest included or offered.</li>
        <li>
          They will not show a sample report. Asking for a redacted example is normal, and a good auditor will
          have one. Ours is public: see our <Link href="/sample-audit-report">sample audit report</Link>.
        </li>
      </ul>
      <p>
        Our own audits follow the stages on this page. The{" "}
        <Link href="/services/accessibility-audits">audit services page</Link> lists the sample, timeline, report
        contents and retests for each package, so you can check us against this list too.
      </p>

      <h2 id="sources">Sources</h2>
      <ul>
        <li>
          W3C, WCAG Evaluation Methodology (WCAG-EM) 2.0, Group Note 23 July 2026. “Involving users”, Step 1.3
          (support baseline), Steps 3.1 to 3.3 (sampling), Step 5.4 (aggregated scores):{" "}
          <a href="https://www.w3.org/TR/wcag-em-2/" rel="noopener" className="break-all">
            https://www.w3.org/TR/wcag-em-2/
          </a>
        </li>
        <li>
          W3C, Web Content Accessibility Guidelines (WCAG) 2.2, section 5.2.1, Note 2 on Level AAA:{" "}
          <a href="https://www.w3.org/TR/WCAG22/#cc1" rel="noopener" className="break-all">
            https://www.w3.org/TR/WCAG22/#cc1
          </a>
        </li>
        <li>
          W3C WAI, Involving Users in Evaluating Web Accessibility:{" "}
          <a href="https://www.w3.org/WAI/test-evaluate/involving-users/" rel="noopener" className="break-all">
            https://www.w3.org/WAI/test-evaluate/involving-users/
          </a>
        </li>
        <li>
          Accessibility.build, {AUDIT_MARKET_PRICE.sourceLabel}:{" "}
          <Link href={AUDIT_MARKET_PRICE.sourceRoute}>{AUDIT_MARKET_PRICE.sourceRoute}</Link>
        </li>
      </ul>
    </GuideShell>
  )
}
