import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"

// Researched 2 December 2026. Sources are listed at the end of the page. Facts to recheck
// when this page is next reviewed: ITI VPAT edition (2.5Rev, April 2025), HECVAT question numbering, Title II dates if NFB v. DOJ is decided.

const route = "/guides/vpat-request-deadline"
const title = "Customer Asked for a VPAT? What to Do This Week"
const description =
  "A buyer wants your VPAT or accessibility questionnaire by Friday. What to send this week, how to fill in an honest ACR, and what to avoid."
const datePublished = "2026-12-02"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "customer asked for a vpat",
    "vpat request",
    "how fast can i get a vpat",
    "vpat for a contract",
    "accessibility questionnaire vendor",
    "vpat deadline",
    "how to fill out a vpat",
    "partially supports vpat",
    "accessibility roadmap",
    "hecvat accessibility"
  ],
})

const faqs: FaqItem[] = [
  {
    "question": "Can I get a VPAT in 48 hours?",
    "answer": "You can fill in a template in 48 hours, but not an honest one, unless you already have recent audit evidence for the current version. In two days, send a holding reply with a firm date, a named contact and your questionnaire answers."
  },
  {
    "question": "Is \"Partially Supports\" going to lose me the deal?",
    "answer": "Not usually. Federal guidance says partly conforming products can still be considered and compared (Section508.gov). Buyers compare vendors, and most products have gaps. Clear remarks and a dated roadmap matter more than a perfect score."
  },
  {
    "question": "Can I mark criteria \"Not Evaluated\" if I run out of time?",
    "answer": "Not at Level A or AA. ITI's 2.5Rev template allows \"Not Evaluated\" only for Level AAA criteria, and every criterion at a level you report on must be answered."
  },
  {
    "question": "Does an ACR need to be done by a third party?",
    "answer": "No. ITI and Section508.gov both treat the vendor as responsible for the report. Third-party testing is often more credible to buyers, and some questionnaires ask about it directly."
  },
  {
    "question": "How often should we update the ACR?",
    "answer": "Whenever the product changes materially. Section508.gov says each product change or update may require a new ACR. The 2021 HECVAT accessibility questions asked whether the report had been created or updated within the past year, so treat twelve months as the outside limit."
  },
  {
    "question": "Which VPAT edition should I use?",
    "answer": "Match it to the buyer: 508 or INT for US federal, EU for European public sector, WCAG for most commercial buyers. If you sell into several markets, the INT edition covers all three standards in one report."
  }
]

const sections = [
  {
    "id": "the-short-answer",
    "title": "The short answer"
  },
  {
    "id": "what-the-buyer-actually-needs",
    "title": "What the buyer actually needs"
  },
  {
    "id": "a-realistic-timeline",
    "title": "A realistic timeline"
  },
  {
    "id": "how-to-fill-in-the-acr-honestly",
    "title": "How to fill in the ACR honestly"
  },
  {
    "id": "what-not-to-do",
    "title": "What not to do"
  },
  {
    "id": "send-an-accessibility-roadmap-with-it",
    "title": "Send an accessibility roadmap with it"
  },
  {
    "id": "when-to-get-a-third-party-evaluation",
    "title": "When to get a third-party evaluation"
  },
  {
    "id": "need-help-this-week",
    "title": "Need help this week?"
  }
]

export default function VpatRequestDeadlinePage() {
  return (
    <GuideShell
      route={route}
      crumb="VPAT request"
      badge="Procurement"
      title={title}
      h1="Your customer asked for a VPAT by Friday: what to do"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="vpat accessibility conformance report acr procurement section 508 en 301 549 compliance documentation audit roadmap"
      intro={
        <>
<p>A deal is nearly done. Then procurement sends one more email: &quot;Please provide your VPAT and complete the attached accessibility questionnaire by Friday.&quot; You do not have a VPAT. You may not know what one is.</p>
<p className="mt-4">This guide is about the next few days. If you want the background on what a VPAT and an Accessibility Conformance Report are, read the <Link href="/guides/vpat-accessibility-conformance-report">VPAT and ACR guide</Link> first. Here we cover what to send, what can honestly be done in two days, two weeks or six weeks, and what not to do under pressure.</p>
        </>
      }
    >
<h2 id="the-short-answer">The short answer</h2>
<p>You cannot produce a credible Accessibility Conformance Report (ACR) from nothing by Friday. An ACR is a filled-in VPAT, and every answer in it is supposed to rest on testing. What you can do by Friday is reply with a clear, honest status: what you know, when the full report will arrive, who the buyer can talk to, and what you are already fixing.</p>
<p>Most buyers are not expecting perfection. They are expecting a report they can trust and a plan for the gaps. Federal guidance says a product that only partly conforms can still be considered and compared with similar products (<a href="https://www.section508.gov/sell/acr-vpat-faq/" rel="noopener">Section508.gov ACR FAQ</a>). A rushed report that claims everything works is a bigger problem than an honest one with gaps.</p>
<h2 id="what-the-buyer-actually-needs">What the buyer actually needs</h2>
<p>Read the request carefully before you do anything else. It usually tells you three things.</p>
<p><strong>Which edition they want.</strong> ITI, the industry body that publishes the template, offers four editions of the current version, VPAT 2.5Rev, released in April 2025 (<a href="https://www.itic.org/policy/accessibility/vpat" rel="noopener">ITI</a>):</p>
<GuideTable caption="VPAT editions and who asks for them">
<thead><tr>
<th scope="col">Edition</th>
<th scope="col">Covers</th>
<th scope="col">Usually asked for by</th>
</tr></thead><tbody>
<tr><td>WCAG</td><td>WCAG 2.0, 2.1 and 2.2</td><td>Commercial and enterprise buyers</td></tr>
<tr><td>Revised Section 508</td><td>US federal ICT standards</td><td>US federal agencies and their contractors</td></tr>
<tr><td>EU</td><td>EN 301 549, the European standard</td><td>European public-sector buyers</td></tr>
<tr><td>INT</td><td>All three</td><td>Vendors selling across markets</td></tr>
</tbody></GuideTable>
<p>US federal buyers need the 508 or INT edition, because only those cover all the Revised 508 requirements (<a href="https://www.section508.gov/sell/how-to-create-acr-with-vpat/" rel="noopener">Section508.gov</a>). If the buyer does not say, ask. Producing the wrong edition wastes your week.</p>
<p><strong>Which standard they measure against.</strong> The Revised Section 508 Standards (36 CFR part 1194) adopt WCAG 2.0 Level A and AA for web content and software (<a href="https://www.access-board.gov/ict/" rel="noopener">US Access Board</a>). US state and local governments are now working to WCAG 2.1 AA under the Justice Department&rsquo;s Title II rule (<a href="https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H/section-35.200" rel="noopener">28 CFR 35.200</a>), so a city or state university may ask about 2.1. Our <Link href="/compliance/title-ii">Title II hub</Link> has the dates. Many commercial buyers now ask for WCAG 2.2 AA.</p>
<p><strong>Whether there is a questionnaire as well.</strong> Universities often send the HECVAT, a shared vendor assessment spreadsheet maintained in the higher-education community. The accessibility questions added to it in 2021 asked, among other things, whether a VPAT or ACR has been created or updated within the past year, whether a third-party expert has audited the most recent version, whether you can provide a detailed accessibility roadmap with delivery timelines, whether every function works with a keyboard alone, and who your accessibility contact is (<a href="https://accessinghigherground.org/wp/wp-content/uploads/2022/04/QuestionsforAccessibleProcurement-HECVAT-AHG-22-Handout-KyleShachmut.pdf" rel="noopener">Shachmut, AHG 2022 handout</a>). Question numbers may differ in the current edition, but expect those themes in any questionnaire.</p>
<p>Notice what is being tested there. It is not only conformance. Buyers want to know whether you have a process, a named contact and a plan.</p>
<h2 id="a-realistic-timeline">A realistic timeline</h2>
<GuideTable caption="What you can deliver in the time available">
<thead><tr>
<th scope="col">Time available</th>
<th scope="col">What you can honestly deliver</th>
</tr></thead><tbody>
<tr><td><strong>By Friday (2 to 3 days)</strong></td><td>A holding reply with a date for the ACR. A named accessibility contact. Honest answers to the questionnaire, including &quot;no&quot; where the answer is no. A short summary of any testing you already have.</td></tr>
<tr><td><strong>About 2 weeks</strong></td><td>An ACR, if you already hold recent audit evidence for the current version. Or a focused audit of a small product area. A written accessibility roadmap.</td></tr>
<tr><td><strong>4 to 6 weeks</strong></td><td>A manual audit of the journeys the buyer will use, followed by an ACR built on that evidence, with remarks and a roadmap for every gap.</td></tr>
</tbody></GuideTable>
<p>A free automated scan, such as our <Link href="/tools/url-accessibility-auditor">URL accessibility auditor</Link>, is useful in the first two days to see how big the problem is. It is not an ACR. Automated tools cannot judge most criteria on their own, which is why ITI asks every report to describe its evaluation methods. Our guide to <Link href="/guides/automated-vs-manual-accessibility-testing">automated and manual testing</Link> explains the gap.</p>
<h3 id="what-to-send-by-friday">What to send by Friday</h3>
<p>A holding reply works when it is specific. Something like:</p>
<blockquote><p>We have not yet published an Accessibility Conformance Report for [product]. We are commissioning an evaluation against WCAG 2.2 Level AA using the VPAT 2.5Rev [edition] and expect to deliver the ACR by [date]. In the meantime, [name, email] is our accessibility contact. Our completed questionnaire is attached. Known issues and our plan to address them are summarised below.</p></blockquote>
<p>Then attach whatever evidence you have: a recent audit, a list of known issues, your accessibility statement if you have one. Procurement teams deal with gaps all the time. Silence and vagueness are what stall deals.</p>
<h2 id="how-to-fill-in-the-acr-honestly">How to fill in the ACR honestly</h2>
<p>Each criterion gets one conformance level. ITI&rsquo;s definitions, from the 2.5Rev template, are (<a href="https://www.itic.org/report/vpat-2-5rev-wcag-april-2025/" rel="noopener">VPAT 2.5Rev WCAG edition</a>):</p>
<ul><li><strong>Supports:</strong> the product has at least one method that meets the criterion without known defects, or meets it with equivalent facilitation.</li><li><strong>Partially Supports:</strong> some functionality does not meet the criterion.</li><li><strong>Does Not Support:</strong> the majority of functionality does not meet the criterion.</li><li><strong>Not Applicable:</strong> the criterion is not relevant to the product.</li><li><strong>Not Evaluated:</strong> the product has not been tested against the criterion. ITI allows this only for Level AAA criteria.</li></ul>
<p>That last rule matters under deadline pressure. You cannot mark Level A or AA criteria &quot;Not Evaluated&quot; because you ran out of time. When you report on a level, ITI requires an answer for every criterion at that level. Federal buyers are told to treat &quot;Not Evaluated&quot; as no assurance of accessibility at all (<a href="https://www.section508.gov/buy/understand-claims/" rel="noopener">Section508.gov</a>).</p>
<p><strong>Partially Supports is normal.</strong> Almost every real product has some. Federal buyers read both Partially Supports and Does Not Support as non-conformance and then look at which criteria are affected and what the impact is (<a href="https://www.section508.gov/buy/understand-claims/" rel="noopener">Section508.gov</a>). A clear Partially Supports with a good remark tells the buyer far more than an unconvincing Supports.</p>
<p><strong>Remarks do the work.</strong> For Partially Supports and Does Not Support, ITI says the remarks should name the functions or features with issues and explain how they fall short. If a criterion does not apply, explain why. If you offer an accessible alternative, describe it. Compare:</p>
<ul><li>Weak: &quot;Partially supports. Improvements planned.&quot;</li><li>Useful: &quot;Partially Supports. The date picker in Create Invoice cannot be operated by keyboard. Users can type the date into the text field instead. Fix scheduled for release 4.3 (March 2027).&quot;</li></ul>
<p><strong>Mind the details reviewers check.</strong> ITI&rsquo;s minimum content includes the product name and version, the report date (at least month and year), contact information, the evaluation methods used and the standards covered. The template and name are registered service marks of ITI, so write &quot;VPAT®&quot;, and the finished report must itself be accessible. The template is free to use without ITI membership, but deviating from ITI&rsquo;s essential requirements means you may not call the result a VPAT (<a href="https://www.itic.org/policy/accessibility/vpat" rel="noopener">ITI</a>). One more: in the WCAG 2.0 and 2.1 tables, ITI says to answer 4.1.1 Parsing as Supports, following the 2023 errata. It is removed from WCAG 2.2.</p>
<h2 id="what-not-to-do">What not to do</h2>
<p><strong>Do not mark Supports everywhere.</strong> A report with every row at Supports and empty remarks is the first thing an experienced reviewer distrusts. Section508.gov tells buyers to verify vendor claims with their own testing where they can, and some agencies and universities do exactly that.</p>
<p><strong>Do not copy a competitor&rsquo;s ACR.</strong> It describes a different product, so every answer is a guess about yours. ITI also makes the vendor responsible for &quot;the integrity of the data in the report&quot;.</p>
<p><strong>Do not use an overlay vendor&rsquo;s auto-generated VPAT.</strong> An overlay is a script added to a site that claims to fix accessibility automatically. In April 2025 the US Federal Trade Commission finalised an order requiring accessiBe to pay $1 million and barring it from claiming its automated products can make any website WCAG-compliant without evidence to support that claim (<a href="https://ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million" rel="noopener">FTC</a>). A conformance report built on the same kind of claim inherits the same weakness. See our <Link href="/guides/accessibility-overlays">guide to accessibility overlays</Link>.</p>
<p><strong>Do not overpromise in the contract.</strong> Accessibility claims in a public contract can carry legal weight. In California, a blind advocate sued the companies that built the state parks reservation website under the California False Claims Act, arguing the contract required an accessible site and the one delivered was not. The case settled in 2023, with the defendants paying a total of $2 million in damages and fees (<a href="https://www.relmanlaw.com/news-513" rel="noopener">Relman Colfax</a>). That case was about contract promises, not a VPAT, and we have not found a reported case turning on a VPAT alone. The general point stands: a written conformance claim given to a public buyer is a statement you may have to defend. This is general information, not legal advice.</p>
<h2 id="send-an-accessibility-roadmap-with-it">Send an accessibility roadmap with it</h2>
<p>The roadmap is what turns &quot;Partially Supports&quot; from a red flag into a managed risk. It does not need to be long. For each known issue, list:</p>
<ol><li>The criterion and the feature affected.</li><li>Who it affects and how badly (for example, &quot;screen reader users cannot complete checkout&quot;).</li><li>The workaround or support you offer in the meantime.</li><li>A target release or quarter, and an owner.</li></ol>
<p>Add a short paragraph on process: how you test new releases, how users report accessibility problems, and when you will refresh the ACR. Those are the same questions the HECVAT asks. Then keep the dates. A roadmap that slips every quarter does more damage at renewal than having no roadmap at all.</p>
<h2 id="when-to-get-a-third-party-evaluation">When to get a third-party evaluation</h2>
<p>Self-assessment is allowed. Section508.gov describes vendors as the ones who usually complete their own ACR. Bring in an independent evaluator when:</p>
<ul><li>The buyer or questionnaire asks whether a third party has audited the product.</li><li>You are selling to US federal, state or university buyers who test claims themselves.</li><li>Nobody on your team has tested with a keyboard and screen reader before.</li><li>The contract value makes a rejected or disputed report expensive.</li></ul>
<p>Whoever does the testing, the order is the same: test first, write second. Our guide on <Link href="/guides/how-to-audit-website-accessibility">how to audit a website for accessibility</Link> walks through the method, and the <Link href="/checklists/wcag-2-2">WCAG 2.2 checklist</Link> lists the criteria.</p>
<h2 id="need-help-this-week">Need help this week?</h2>
<p>If you have audit evidence, the <Link href="/services/compliance-documentation">compliance documentation service</Link> turns it into a WCAG-edition ACR with criterion-level remarks ($3,400, two to three weeks once the evidence is accepted, with Section 508 or EN 301 549 editions as a $650 add-on). If you need the roadmap, policy and a reusable questionnaire answer bank first, the Procurement Readiness Pack is $1,600 over two weeks. Accessibility statements start at $450. If there is no recent evidence, an <Link href="/services/accessibility-audits">accessibility audit</Link> comes first, from $950 for a small product area. Either way, you can send the buyer a real date by Friday.</p>
<h2 id="sources">Sources</h2>
<ul><li>ITI, VPAT page (current version 2.5Rev, four editions, April 2025; free to all): <a href="https://www.itic.org/policy/accessibility/vpat" rel="noopener" className="break-all">https://www.itic.org/policy/accessibility/vpat</a></li><li>ITI, VPAT 2.5Rev WCAG edition (conformance terms, Not Evaluated AAA-only rule, remarks requirements, minimum content, service mark, 4.1.1 note): <a href="https://www.itic.org/report/vpat-2-5rev-wcag-april-2025/" rel="noopener" className="break-all">https://www.itic.org/report/vpat-2-5rev-wcag-april-2025/</a> (template file: <a href="https://www.itic.org/dotAsset/67270ffc-91e8-4812-9481-8067621f24fd.docx" rel="noopener" className="break-all">https://www.itic.org/dotAsset/67270ffc-91e8-4812-9481-8067621f24fd.docx</a>)</li><li>ITI edition pages: <a href="https://www.itic.org/report/vpat-2-5rev-508-april-2025/" rel="noopener" className="break-all">https://www.itic.org/report/vpat-2-5rev-508-april-2025/</a> , <a href="https://www.itic.org/report/vpat-2-5rev-eu-april-2025/" rel="noopener" className="break-all">https://www.itic.org/report/vpat-2-5rev-eu-april-2025/</a> , <a href="https://www.itic.org/report/vpat-2-5rev-int-april-2025/" rel="noopener" className="break-all">https://www.itic.org/report/vpat-2-5rev-int-april-2025/</a></li><li>Section508.gov, Understand claims (how buyers read conformance levels, independent validation): <a href="https://www.section508.gov/buy/understand-claims/" rel="noopener" className="break-all">https://www.section508.gov/buy/understand-claims/</a></li><li>Section508.gov, ACR and VPAT FAQ (partial conformance can still be considered; updates on product change; purchase may not proceed without an ACR): <a href="https://www.section508.gov/sell/acr-vpat-faq/" rel="noopener" className="break-all">https://www.section508.gov/sell/acr-vpat-faq/</a></li><li>Section508.gov, How to create an ACR with a VPAT (508/INT editions for federal; Not Evaluated only in AAA table): <a href="https://www.section508.gov/sell/how-to-create-acr-with-vpat/" rel="noopener" className="break-all">https://www.section508.gov/sell/how-to-create-acr-with-vpat/</a></li><li>Section508.gov, Soliciting and evaluating ACRs course: <a href="https://www.section508.gov/training/courses/soliciting-and-evaluating-acrs/" rel="noopener" className="break-all">https://www.section508.gov/training/courses/soliciting-and-evaluating-acrs/</a></li><li>US Access Board, Revised 508 Standards (36 CFR part 1194; WCAG 2.0 A and AA by reference; final rule 18 January 2017): <a href="https://www.access-board.gov/ict/" rel="noopener" className="break-all">https://www.access-board.gov/ict/</a></li><li>eCFR, 28 CFR 35.200 (Title II web rule, WCAG 2.1 AA): <a href="https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H/section-35.200" rel="noopener" className="break-all">https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H/section-35.200</a></li><li>Kyle Shachmut, &quot;Questions to Gain the Right Insights for Accessible Procurement&quot;, AHG 2022 handout (HECVAT 2021 accessibility questions DOCU-12, ITAC-01 to ITAC-09, GENL 11 to 13): <a href="https://accessinghigherground.org/wp/wp-content/uploads/2022/04/QuestionsforAccessibleProcurement-HECVAT-AHG-22-Handout-KyleShachmut.pdf" rel="noopener" className="break-all">https://accessinghigherground.org/wp/wp-content/uploads/2022/04/QuestionsforAccessibleProcurement-HECVAT-AHG-22-Handout-KyleShachmut.pdf</a></li><li>FTC, &quot;FTC Approves Final Order Requiring accessiBe to Pay $1 Million&quot;, 22 April 2025: <a href="https://ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million" rel="noopener" className="break-all">https://ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million</a></li><li>Relman Colfax, Bashin v. Conduent settlement (California False Claims Act, final approval 8 November 2023, $2 million in damages and fees): <a href="https://www.relmanlaw.com/news-513" rel="noopener" className="break-all">https://www.relmanlaw.com/news-513</a></li><li>Lainey Feingold, background on the same case: <a href="https://www.lflegal.com/2019/07/false-claim" rel="noopener" className="break-all">https://www.lflegal.com/2019/07/false-claim</a></li><li>Internal: lib/service-pricing.ts (documentation and audit tiers), app/services/compliance-documentation/page.tsx, lib/title-ii/data.ts</li></ul>
    </GuideShell>
  )
}
