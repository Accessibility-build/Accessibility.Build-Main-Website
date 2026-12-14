import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"
import { SourcesList } from "@/components/compliance/sources-list"
import { FEDERAL_WEBSITE_LAWSUITS } from "@/lib/data/site-facts"
import { SHARED_SOURCES, lawSource, rulingSource, type PageSource } from "@/lib/data/sources"

// Buyer-intent page: people search for this after a letter arrives, the moment an audit
// is actually needed. Legal facts: ADA Title III private remedies are injunctive relief
// plus fees (42 U.S.C. 12188(a)(1), 12205); California Unruh Act minimum $4,000 per
// violation (Civ. Code 52(a)); federal answer deadline 21 days after service (FRCP
// 12(a)(1)(A)(i)); DOJ web guidance of 18 March 2022. Lawsuit and widget numbers come
// from lib/data/lawsuit-statistics.ts (Seyfarth 2025, UsableNet October 2026, FTC
// accessiBe final order 22 April 2025). Refresh those figures when that file changes.
// Deliberately no settlement dollar figures: the sourced ones live on the cost guide.

const route = "/guides/ada-demand-letter"
const title = "Got an ADA Website Demand Letter? What to Do Next"
const description =
  "Got an ADA website demand letter? What it means, what to do in the first 72 hours and 30 days, mistakes to avoid, and how an audit helps."
const datePublished = "2026-12-02"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "ada demand letter",
    "ada website demand letter",
    "website accessibility demand letter",
    "received ada demand letter what to do",
    "ada compliance letter website",
    "how to respond to ada demand letter",
    "accessibility lawsuit letter",
    "ada website lawsuit",
    "wcag demand letter",
  ],
})

const faqs: FaqItem[] = [
  {
    question: "Is an ADA demand letter the same as a lawsuit?",
    answer:
      "No. A demand letter is a request, usually from a plaintiff's law firm, to pay and fix your website before they file. Nothing has been filed in court yet. A lawsuit starts when a complaint is filed and you are formally served with it and a summons. In federal court you then have 21 days from service to respond. Treat a letter seriously, because unanswered letters often become lawsuits, but it does not carry a court deadline.",
  },
  {
    question: "Can I just ignore an ADA website demand letter?",
    answer:
      "Ignoring it is the riskiest option. The firm has usually already documented barriers on your site, and silence tells them you have no plan. Many letters become filed complaints, and then you pay for a lawyer under a court deadline instead of negotiating calmly. Speak to a lawyer before the date in the letter, even if the letter turns out to be weak.",
  },
  {
    question: "Do I have to pay money under the ADA?",
    answer:
      "Under federal ADA Title III, a private plaintiff can win an order to fix the site plus attorney's fees and costs, not damages. That is why the money in a demand is mostly fees. State laws change this: California's Unruh Act sets a minimum of $4,000 per violation, and New York's human rights laws allow damages, which is why letters tied to those states ask for more.",
  },
  {
    question: "Will fixing my website make the claim go away?",
    answer:
      "Not automatically. Courts have disagreed about whether fixing a website ends a case, because a site can be changed back. Fixing the barriers is still essential: it limits future claims, it is usually required by any settlement, and it strengthens your position. Do it with your lawyer's knowledge, and keep records of what changed and when.",
  },
  {
    question: "Should I install an accessibility widget or overlay after getting a letter?",
    answer:
      "No. A widget does not fix the underlying code, and sites using one are still sued. In October 2026 alone, 107 of the 431 businesses UsableNet tracked as newly sued were running a third-party accessibility widget. In 2025 the FTC ordered overlay vendor accessiBe to pay $1 million over claims that its tool could make any site compliant.",
  },
  {
    question: "What standard will a settlement require?",
    answer:
      "Settlements usually require the site to meet WCAG at Level AA, most often version 2.1 or 2.2, within an agreed period, often with an accessibility statement, staff training and periodic testing. Title III itself names no technical standard for private businesses, but WCAG is what courts, plaintiffs and the Department of Justice point to.",
  },
]

const sections = [
  { id: "first-72-hours", title: "The first 72 hours" },
  { id: "letter-vs-lawsuit", title: "Letter or lawsuit?" },
  { id: "what-it-claims", title: "What the letter usually claims" },
  { id: "thirty-days", title: "The next 30 days, step by step" },
  { id: "mistakes", title: "Mistakes that make it worse" },
  { id: "audit", title: "Where an audit helps" },
  { id: "after", title: "After it is resolved" },
  { id: "sources", title: "Sources" },
]

// Every URL below is already used on this site for the same statute or figure:
// the helpers read them from the laws tracker and the lawsuit tracker, the DOJ
// guidance link is the one on /compliance/ada, and the UsableNet tracker link
// is the one on /tools/overlay-detector. The 21-day answer deadline (FRCP
// 12(a)(1)(A)(i)) has no source link in the repo, so it is cited in the text
// by rule number only.
const pageSources: PageSource[] = [
  lawSource("ada-title-iii", "ADA.gov, introduction to the ADA", "Title III covers businesses open to the public"),
  {
    label: "US Department of Justice, guidance on web accessibility and the ADA (ADA.gov)",
    href: "https://www.ada.gov/resources/web-guidance/",
    note: "Published 18 March 2022",
  },
  lawSource(
    "california-unruh",
    "California Civil Code section 51, Unruh Civil Rights Act (leginfo)",
    "The $4,000 minimum per violation is in section 52(a)",
  ),
  { ...SHARED_SOURCES.seyfarth2025, note: `Source of the ${FEDERAL_WEBSITE_LAWSUITS.year} federal filing count` },
  {
    label: "UsableNet, ADA website compliance lawsuit tracker",
    href: "https://info.usablenet.com/ada-website-compliance-lawsuit-tracker",
    note: "Source of the October 2026 monthly figures",
  },
  rulingSource("accessiBe", "Federal Trade Commission, final order against accessiBe (22 April 2025)"),
  SHARED_SOURCES.lawsuitTracker,
]

export default function AdaDemandLetterGuidePage() {
  return (
    <GuideShell
      route={route}
      crumb="ADA demand letter"
      badge="Law and litigation"
      title={title}
      h1="Received an ADA website demand letter? What to do next"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="ada demand letter accessibility lawsuit settlement ada website lawsuit cost wcag 2.1 aa audit accessibility statement overlays litigation unruh act"
      intro={
        <>
          <p>
            A demand letter says a disabled person could not use your website, that this breaks the Americans
            with Disabilities Act, and that you should pay and fix the site before a lawsuit is filed. It is
            stressful, but it is also the cheapest point at which to deal with the problem. This guide covers
            what the letter means, what to do first, and the mistakes that turn a letter into a lawsuit.
          </p>
          <p className="mt-4 text-base">
            This is general information, not legal advice. Speak to a lawyer who handles ADA Title III
            website claims about your specific letter.
          </p>
        </>
      }
    >
      <h2 id="first-72-hours">The first 72 hours</h2>
      <ol>
        <li>
          <strong>Do not ignore it, and do not reply yourself.</strong> Anything you write can be used later.
          Note the deadline in the letter and pass the response to a lawyer.
        </li>
        <li>
          <strong>Keep everything.</strong> Save the letter, the envelope or email, and any attachments such as
          screenshots or a list of barriers. Do not delete pages or old versions of the site.
        </li>
        <li>
          <strong>Check your insurance.</strong> Some business policies, often employment practices or cyber
          liability cover, include ADA claims or defence costs, and most expect prompt notice. Tell your broker
          now.
        </li>
        <li>
          <strong>Find a lawyer who has handled website accessibility claims.</strong> This is a specialist area.
          A general business lawyer may not know how these firms negotiate.
        </li>
        <li>
          <strong>Hold off on rushed site changes and widgets.</strong> Fixing things is the right goal, but do it
          as a planned, documented project your lawyer knows about, not a panicked weekend of edits.
        </li>
      </ol>

      <h2 id="letter-vs-lawsuit">Letter or lawsuit?</h2>
      <p>
        What you received decides how fast you need to move. Check which of these it is before anything else.
      </p>
      <GuideTable caption="Demand letter compared with a filed lawsuit">
        <thead>
          <tr>
            <th scope="col">What arrived</th>
            <th scope="col">What it means</th>
            <th scope="col">Deadline</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>A letter or email from a law firm</td>
            <td>A demand. Nothing has been filed in court.</td>
            <td>Only the date the firm sets. Not a court deadline, but often followed by a filing if missed.</td>
          </tr>
          <tr>
            <td>A complaint and a summons, formally served</td>
            <td>A lawsuit has been filed, in federal or state court.</td>
            <td>Set by the court. In federal court, 21 days from service to respond.</td>
          </tr>
          <tr>
            <td>A complaint from a customer, with no lawyer involved</td>
            <td>Feedback, not a legal claim, but a sign the same barriers could draw one.</td>
            <td>None, but fixing the barrier quickly is the best answer.</td>
          </tr>
        </tbody>
      </GuideTable>
      <p>
        Website claims are common. <a href={FEDERAL_WEBSITE_LAWSUITS.sourceUrl}>Seyfarth Shaw</a> counted{" "}
        {FEDERAL_WEBSITE_LAWSUITS.countLabel} website accessibility lawsuits in US federal courts in{" "}
        {FEDERAL_WEBSITE_LAWSUITS.year}, {FEDERAL_WEBSITE_LAWSUITS.changePercent}% more than the year before, and
        many more cases are filed in New York and California state courts. See the{" "}
        <Link href="/research/accessibility-lawsuits">accessibility lawsuit tracker</Link> for the current
        figures.
      </p>

      <h2 id="what-it-claims">What the letter usually claims</h2>
      <p>Most website demand letters follow the same pattern:</p>
      <ul>
        <li>
          <strong>A named or unnamed person</strong> who is blind, has low vision or uses a keyboard, and says
          they tried to use your site, often to buy something or book something.
        </li>
        <li>
          <strong>A list of barriers</strong>, often taken from an automated scan: images without alt text,
          unlabelled form fields, links with no text, poor colour contrast, or a checkout that cannot be used
          with a keyboard or screen reader.
        </li>
        <li>
          <strong>A legal basis</strong>: ADA Title III, and often a state law such as California&rsquo;s Unruh
          Act or New York&rsquo;s human rights laws, which allow damages that federal law does not.
        </li>
        <li>
          <strong>A demand</strong> for a payment, usually framed as fees, plus a promise to make the site meet
          WCAG within a set time.
        </li>
      </ul>
      <p>
        Under federal law, a private plaintiff cannot win damages, only an order to fix the site plus their
        lawyer&rsquo;s fees. That is why the money asked for is mostly fees, and why letters tied to California
        or New York tend to ask for more. For what these claims typically cost, see{" "}
        <Link href="/guides/ada-website-lawsuit-cost">how much an ADA website lawsuit costs</Link>.
      </p>

      <h2 id="thirty-days">The next 30 days, step by step</h2>
      <h3>1. Check who sent it</h3>
      <p>
        Search the firm&rsquo;s name and the person named in the letter. Free court search tools such as
        CourtListener show whether the same plaintiff or firm has filed many similar cases, which tells your
        lawyer how they usually negotiate. Make sure the firm is real before anyone sends money.
      </p>
      <h3>2. Record the site as it is today</h3>
      <p>
        Save copies of the pages the letter names, with dates. Your lawyer will want to know what the site
        looked like when the claim was made, and later what changed.
      </p>
      <h3>3. Find out which claims are true</h3>
      <p>
        The letter&rsquo;s list is a starting point, not a finding. Some items will be real, some will be scanner
        noise, and some real problems will be missing. An independent{" "}
        <Link href="/services/accessibility-audits">accessibility audit</Link> tests the named pages and the
        key journeys with a keyboard and a screen reader and tells your lawyer exactly where you stand.
      </p>
      <h3>4. Start a remediation plan</h3>
      <p>
        Fix the most serious barriers first: anything that stops someone completing a purchase, booking or form.
        Write the plan down with dates. A credible plan already under way is one of the few things that reliably
        improves a negotiation, and it is usually required by any settlement anyway.
      </p>
      <h3>5. Let your lawyer respond</h3>
      <p>
        Your lawyer may negotiate the amount and the terms, challenge a weak claim, or reach a settlement that
        sets out what will be fixed and by when. Read any proposed WCAG version, deadline and testing
        requirement carefully, because you will have to meet them.
      </p>

      <h2 id="mistakes">Mistakes that make it worse</h2>
      <ul>
        <li>
          <strong>Installing an overlay or widget.</strong> It does not fix the code, and widget sites are sued
          all the time: 107 of the 431 businesses UsableNet tracked as newly sued in October 2026 were running
          one. The FTC ordered overlay vendor accessiBe to pay $1 million in 2025 over its compliance claims. See{" "}
          <Link href="/guides/accessibility-overlay-alternatives">what to do instead of an overlay</Link>.
        </li>
        <li>
          <strong>Paying without fixing anything.</strong> A settlement covers one plaintiff. The same barriers
          remain for the next one: 97 of those 431 October defendants had been sued before.
        </li>
        <li>
          <strong>Arguing directly with the firm.</strong> Emails and phone calls with you are evidence. Route
          everything through your lawyer.
        </li>
        <li>
          <strong>Taking the site down.</strong> Removing pages or content can look like destroying evidence and
          does not answer the claim.
        </li>
        <li>
          <strong>Agreeing to impossible terms.</strong> A promise to make every page conform within 30 days is a
          promise you will break. Agree a realistic scope and timeline.
        </li>
      </ul>

      <h2 id="audit">Where an audit helps</h2>
      <p>An audit after a demand letter does three jobs:</p>
      <ul>
        <li>
          <strong>It gives your lawyer facts.</strong> Which claimed barriers are real, which are not, and what
          else a second plaintiff could find.
        </li>
        <li>
          <strong>It becomes the remediation plan.</strong> Each finding names the element, the WCAG success
          criterion it fails and how to fix it, ranked by how badly it blocks people.
        </li>
        <li>
          <strong>It shows good faith.</strong> A dated report and a plan under way show the business is acting,
          not waiting.
        </li>
      </ul>
      <p>
        An automated scan is a useful first look, and you can run a{" "}
        <Link href="/tools/url-accessibility-auditor">free scan of one page</Link> right now, but scans catch only
        part of WCAG. The barriers in demand letters, such as checkouts that fail with a screen reader, need
        manual testing. Our <Link href="/services/accessibility-audits">accessibility audits</Link> have published
        prices and a fixed scope, and we can work alongside your lawyer.{" "}
        <Link href="/contact">Get in touch</Link> if you have a deadline.
      </p>
      <p>
        Whoever you hire, our guide to{" "}
        <Link href="/guides/what-to-expect-accessibility-audit">what to expect from an accessibility audit</Link>{" "}
        covers scoping, timelines and the retest that proves the fixes, which is the evidence your lawyer will
        want.
      </p>

      <h2 id="after">After it is resolved</h2>
      <ul>
        <li>
          <strong>Meet the settlement terms on time</strong>, and keep records of each fix and each test.
        </li>
        <li>
          <strong>Publish an accessibility statement</strong> with a working contact route, so the next person who
          hits a barrier tells you rather than a law firm. See{" "}
          <Link href="/guides/how-to-write-an-accessibility-statement">how to write an accessibility statement</Link>.
        </li>
        <li>
          <strong>Test new features before release.</strong> Most repeat claims come from new pages and redesigns
          that were never checked.
        </li>
        <li>
          <strong>Train the people who build and edit the site</strong>, so the fixes stay fixed.
        </li>
      </ul>
      <p>
        For the wider legal picture, see the <Link href="/compliance/ada">ADA website compliance guide</Link> and,
        for California, the <Link href="/compliance/california">Unruh Act and California guide</Link>.
      </p>

      <SourcesList sources={pageSources} headingId="sources" className="mt-10" />
    </GuideShell>
  )
}
