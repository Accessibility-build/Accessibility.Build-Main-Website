import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"
import { EN_301_549_V4_CITATION, EN_301_549_V4_CITATION_PARAGRAPH } from "@/lib/data/en-301-549-citation"

// Researched 2 December 2026. Sources are listed at the end of the page. Facts to recheck
// when this page is next reviewed: ADA.gov web guidance page still live. The EN 301 549 V4.1.1
// Official Journal citation status is read from lib/data/en-301-549-citation.ts, so it is
// updated there and not here.

const route = "/guides/accessibility-rfp-clauses"
const title = "Accessibility Clauses for a Website Redesign Brief or RFP"
const description =
  "What to put in a website redesign brief or RFP for accessibility, with copyable clauses for the US, UK and EU, agency questions and acceptance tests."
const datePublished = "2026-12-02"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "accessibility rfp clauses",
    "website redesign rfp accessibility",
    "accessibility contract language",
    "wcag requirements in rfp",
    "accessibility procurement clauses uk",
    "en 301 549 tender",
    "accessibility acceptance testing",
    "agency accessibility questions"
  ],
})

const faqs: FaqItem[] = [
  {
    "question": "Should I require WCAG 2.1 or WCAG 2.2?",
    "answer": "Require WCAG 2.2 Level AA. It is the current W3C Recommendation, and W3C states that content conforming to WCAG 2.2 also conforms to 2.1 and 2.0 (W3C). If a law you follow names 2.1, as the US Title II rule does, meeting 2.2 covers it. Ask for 4.1.1 Parsing to be reported if your policy still requires it."
  },
  {
    "question": "Do I need EN 301 549 if I am in the UK?",
    "answer": "Not usually. UK public bodies are told to meet WCAG 2.2 AA (GOV.UK). If you also sell into the EU and your products or services fall under the European Accessibility Act, name EN 301 549 for that work. Our EAA guide explains who is covered."
  },
  {
    "question": "Can the agency's own testing count as acceptance?",
    "answer": "It can, but then the builders mark their own work. An independent tester gives you evidence the agency cannot dispute, and a record you can show a regulator. Clause 7 lets you choose."
  },
  {
    "question": "What if a third-party tool we need is not accessible?",
    "answer": "Clause 2 makes the agency tell you first. Ask the vendor for its ACR, choose an alternative, or accept the risk and record it in your accessibility statement."
  },
  {
    "question": "Does this apply to a small charity or university site?",
    "answer": "Yes. Size changes the testing effort, not the clauses. Many UK universities fall under the 2018 regulations, and charities providing services have Equality Act 2010 duties. See our UK compliance guide."
  }
]

const sections = [
  {
    "id": "short-answer",
    "title": "Short answer"
  },
  {
    "id": "why-the-brief-matters-more-than-the-build",
    "title": "Why the brief matters more than the build"
  },
  {
    "id": "which-standard-and-law-to-name",
    "title": "Which standard and law to name"
  },
  {
    "id": "the-six-things-your-brief-must-say",
    "title": "The six things your brief must say"
  },
  {
    "id": "copyable-clauses",
    "title": "Copyable clauses"
  },
  {
    "id": "other-model-language-worth-reading",
    "title": "Other model language worth reading"
  },
  {
    "id": "questions-to-ask-agencies-when-shortlisting",
    "title": "Questions to ask agencies when shortlisting"
  },
  {
    "id": "budgeting-for-accessibility",
    "title": "Budgeting for accessibility"
  }
]

export default function AccessibilityRfpClausesPage() {
  return (
    <GuideShell
      route={route}
      crumb="Accessibility RFP clauses"
      badge="Procurement"
      title={title}
      h1="What to put in a website redesign brief or RFP for accessibility"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="accessibility procurement rfp contract clauses wcag 2.2 aa en 301 549 acr vpat audit design review atag"
      intro={
        <>

        </>
      }
    >
<h2 id="short-answer">Short answer</h2>
<p>Name one standard: WCAG 2.2 Level AA. Say what it covers, including documents and third-party tools. Require evidence: manual keyboard and screen reader testing, automated checks, and a conformance report at handover. Tie payment to acceptance testing that you or an independent tester run. Make the agency fix defects at its own cost, under a warranty. Ask for a CMS that helps editors publish accessible content, and for training at handover.</p>
<p>The clauses below are a starting point to adapt with your legal and procurement teams. This page is not legal advice.</p>
<h2 id="why-the-brief-matters-more-than-the-build">Why the brief matters more than the build</h2>
<p>A line such as &quot;the site must be accessible&quot; gives you nothing to enforce. Agencies read it, price it and test it differently. And you keep the legal responsibility when you outsource: UK guidance says you are still responsible &quot;even if you&rsquo;ve outsourced your website to a supplier&quot; (<a href="https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps" rel="noopener">GOV.UK</a>). The contract is how you pass the work, and the cost of mistakes, to the agency.</p>
<h2 id="which-standard-and-law-to-name">Which standard and law to name</h2>
<GuideTable caption="What applies and what to require, by organisation">
<thead><tr>
<th scope="col">Where you are</th>
<th scope="col">Who you are</th>
<th scope="col">What applies</th>
<th scope="col">What to require</th>
</tr></thead><tbody>
<tr><td>United States</td><td>Federal agency</td><td>Section 508. The Revised 508 Standards were harmonised with WCAG 2.0 (<a href="https://www.section508.gov/manage/laws-and-policies/" rel="noopener">Section508.gov</a>).</td><td>WCAG 2.2 AA, plus &quot;and the Revised 508 Standards&quot;</td></tr>
<tr><td>United States</td><td>State or local government</td><td>ADA Title II rule adopting WCAG 2.1 AA. Compliance dates are 26 April 2027 and 26 April 2028 after a 2026 extension (<a href="https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web" rel="noopener">Federal Register</a>).</td><td>WCAG 2.2 AA</td></tr>
<tr><td>United States</td><td>Business or non-profit open to the public</td><td>ADA Title III. The Department of Justice has no regulation with detailed technical standards and calls WCAG &quot;helpful guidance&quot; (<a href="https://www.ada.gov/resources/web-guidance/" rel="noopener">ADA.gov</a>).</td><td>WCAG 2.2 AA</td></tr>
<tr><td>United Kingdom</td><td>Public sector body</td><td>Public Sector Bodies Accessibility Regulations 2018. GOV.UK says sites must meet WCAG 2.2 AA (<a href="https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps" rel="noopener">GOV.UK</a>).</td><td>WCAG 2.2 AA</td></tr>
<tr><td>United Kingdom</td><td>Any organisation providing services</td><td>Equality Act 2010 duty to make reasonable adjustments (<a href="https://www.legislation.gov.uk/ukpga/2010/15/section/20" rel="noopener">legislation.gov.uk</a>). No technical standard is named.</td><td>WCAG 2.2 AA</td></tr>
<tr><td>EU and Ireland</td><td>Public sector body</td><td>Web Accessibility Directive (EU) 2016/2102. EN 301 549 V3.2.1 is the edition cited under it (<Link href="/compliance/en-301-549-v4">EN 301 549 v4 guide</Link>).</td><td>EN 301 549, which includes WCAG AA</td></tr>
<tr><td>EU and Ireland</td><td>Private seller of in-scope products or services, such as e-commerce or banking</td><td>European Accessibility Act, Directive (EU) 2019/882, applied from 28 June 2025 (<a href="https://eur-lex.europa.eu/eli/dir/2019/882/oj" rel="noopener">EUR-Lex</a>). In Ireland, S.I. No. 636 of 2023 (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">Irish Statute Book</a>).</td><td>WCAG 2.2 AA, with EN 301 549 named for conformity evidence</td></tr>
</tbody></GuideTable>
<p><strong>Why WCAG 2.2 AA everywhere.</strong> WCAG 2.2 is the current W3C Recommendation, dated 12 December 2024 (<a href="https://www.w3.org/TR/WCAG22/" rel="noopener">W3C</a>). W3C states that content which conforms to WCAG 2.2 also conforms to WCAG 2.0 and 2.1 (<a href="https://www.w3.org/TR/WCAG22/" rel="noopener">W3C</a>). So one requirement covers Section 508, the Title II rule and the UK regulations. WCAG 2.2 removed 4.1.1 Parsing, so a policy that requires 2.0 or 2.1 may still need it reported (<a href="https://www.w3.org/TR/WCAG22/" rel="noopener">W3C</a>).</p>
<p><strong>When to name EN 301 549.</strong> EN 301 549 is the European standard for ICT accessibility, and its web chapter incorporates WCAG. Name it if you are an EU public body or sell products or services covered by the EAA. Version 4.1.1, published on {EN_301_549_V4_CITATION.publishedOn}, includes WCAG 2.2. {EN_301_549_V4_CITATION_PARAGRAPH} Our <Link href="/compliance/en-301-549-v4">EN 301 549 v4 guide</Link> has the detail. The clause below handles this by naming &quot;the edition currently cited in the Official Journal&quot;.</p>
<p><strong>EU public tenders.</strong> The EU public procurement directive requires that technical specifications for anything used by people take account of accessibility for persons with disabilities, except in duly justified cases. Where EU law sets mandatory accessibility requirements, specifications must refer to them (Directive 2014/24/EU, Article 42(1), <a href="https://eur-lex.europa.eu/eli/dir/2014/24/oj" rel="noopener">EUR-Lex</a>). The EAA states that its Annex I requirements count as mandatory requirements for that purpose (Directive (EU) 2019/882, Article 24, <a href="https://eur-lex.europa.eu/eli/dir/2019/882/oj" rel="noopener">EUR-Lex</a>).</p>
<p><strong>UK public tenders.</strong> The Procurement Act 2023 does not mention accessibility or disability in its technical specifications section (<a href="https://www.legislation.gov.uk/ukpga/2023/54/section/56" rel="noopener">legislation.gov.uk, section 56</a>). Government guidance on the Act says specifications still need to take account of disabled people&rsquo;s needs, through the public sector equality duty in section 149 of the Equality Act 2010 (<a href="https://www.gov.uk/government/publications/procurement-act-2023-guidance-documents-define-phase/guidance-technical-specifications-html" rel="noopener">GOV.UK</a>). So you must write accessibility into the specification yourself.</p>
<h2 id="the-six-things-your-brief-must-say">The six things your brief must say</h2>
<ol><li><strong>The standard.</strong> WCAG 2.2 Level AA, plus EN 301 549 or Section 508 if they apply to you.</li><li><strong>The scope.</strong> Every page, template, component, document, video and third-party tool the agency builds, configures or embeds.</li><li><strong>The evidence.</strong> How the agency will test, with which assistive technology, and what report you get.</li><li><strong>Acceptance.</strong> Who tests before you sign off and pay, and what counts as a pass.</li><li><strong>Remediation and warranty.</strong> Who pays to fix defects, how fast, and for how long after launch.</li><li><strong>The authoring side.</strong> A CMS that helps editors create accessible content, plus training and documentation at handover.</li></ol>
<h2 id="copyable-clauses">Copyable clauses</h2>
<p>Replace the text in square brackets. Where the US, UK and EU wording differs, a note follows the clause.</p>
<h3 id="clause-1-accessibility-standard">Clause 1: Accessibility standard</h3>
<blockquote><p>The Supplier shall design, build and deliver the Website so that it conforms to the Web Content Accessibility Guidelines (WCAG) 2.2, Level A and Level AA success criteria, published by the World Wide Web Consortium (W3C) (&quot;the Accessibility Standard&quot;). Where a later W3C Recommendation of WCAG is published during the Contract, the Parties shall agree in writing whether it applies to work not yet delivered.</p></blockquote>
<p><strong>In plain terms:</strong> one named, versioned standard that both sides can test against.</p>
<ul><li><strong>US federal:</strong> add &quot;and the Revised Section 508 Standards (36 CFR Part 1194)&quot;.</li><li><strong>EU public body or EAA-covered seller:</strong> add &quot;and the requirements of EN 301 549 applicable to web content and software, in the edition currently cited in the Official Journal of the European Union at the date of acceptance&quot;.</li><li><strong>UK public body:</strong> add &quot;so that the Customer can meet its obligations under the Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018&quot;.</li></ul>
<h3 id="clause-2-scope">Clause 2: Scope</h3>
<blockquote><p>The Accessibility Standard applies to all deliverables under this Contract, including: page templates and components; all content states (including error, empty, loading and modal states); forms and user journeys; responsive layouts at all supported screen sizes; documents the Supplier creates or converts, including PDF files; audio and video the Supplier produces; and any third-party component, plug-in, widget or embedded service that the Supplier selects, configures or recommends. Where a third-party product cannot conform, the Supplier shall notify the Customer in writing before using it, describe the gaps, and propose an accessible alternative.</p></blockquote>
<p><strong>In plain terms:</strong> nothing escapes the standard because it is a plug-in or a PDF. Chat widgets, booking tools and cookie banners often fail.</p>
<ul><li><strong>UK public body:</strong> third-party content is exempt only if you neither paid for nor developed it (<a href="https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps" rel="noopener">GOV.UK</a>). See also our <Link href="/guides/pdf-accessibility">PDF accessibility guide</Link>.</li></ul>
<h3 id="clause-3-design-stage-review">Clause 3: Design stage review</h3>
<blockquote><p>Before development begins, the Supplier shall provide designs annotated for accessibility, covering at minimum heading structure, focus order, keyboard interaction, accessible names for controls, colour contrast, target sizes, and error messaging. The Customer may have the designs reviewed by an independent accessibility reviewer. The Supplier shall address findings rated Critical or Serious before development of the affected screens.</p></blockquote>
<p><strong>In plain terms:</strong> catch problems in the design file, where fixing them costs least. An <Link href="/services/design-reviews">independent design review</Link> fits here.</p>
<h3 id="clause-4-testing-and-evidence">Clause 4: Testing and evidence</h3>
<blockquote><p>The Supplier shall test all deliverables against the Accessibility Standard throughout the project using: (a) automated testing tools; (b) manual testing of every success criterion; (c) keyboard-only testing of all user journeys; and (d) testing with at least [two] screen reader and browser combinations agreed with the Customer, such as [NVDA with Firefox or Chrome on Windows] and [VoiceOver with Safari on iOS]. The Supplier shall keep records of the tests performed, the tools and versions used, and the results, and shall provide them to the Customer on request.</p></blockquote>
<p><strong>In plain terms:</strong> automated tools find only part of the problem. Our guide to <Link href="/guides/automated-vs-manual-accessibility-testing">automated versus manual testing</Link> explains the gap.</p>
<ul><li><strong>US federal:</strong> Section508.gov sample language also requires the contractor to test and validate conformance and keep records of testing (<a href="https://section508.gov/buy/define-accessibility-criteria" rel="noopener">Section508.gov</a>).</li></ul>
<h3 id="clause-5-conformance-report-at-handover">Clause 5: Conformance report at handover</h3>
<blockquote><p>Before acceptance, the Supplier shall deliver an Accessibility Conformance Report (ACR) for the Website, using the latest version of the VPAT template for [WCAG / Section 508 / EN 301 549], stating for each success criterion whether it is Supported, Partially Supported or Not Supported, with remarks explaining any gaps. The ACR shall describe the test methods and the sample of pages tested.</p></blockquote>
<p><strong>In plain terms:</strong> a written, criterion-by-criterion statement you can check, and later use for your own accessibility statement. See our <Link href="/guides/vpat-accessibility-conformance-report">VPAT and ACR guide</Link>.</p>
<ul><li><strong>US federal:</strong> Section508.gov&rsquo;s sample acceptance language asks for an ACR based on the latest VPAT before acceptance (<a href="https://section508.gov/buy/define-accessibility-criteria" rel="noopener">Section508.gov</a>).</li><li><strong>UK and EU:</strong> the ACR feeds the accessibility statement your regulations require. Use the EN 301 549 edition of the VPAT for EU work. Canada&rsquo;s federal model language also asks for an ACR prepared by a third party or qualified in-house expert (<a href="https://gccatalogue.alpha.canada.ca/patterns/accessibilityprocurement-EN.html" rel="noopener">GC Catalogue</a>).</li></ul>
<h3 id="clause-6-defect-severity">Clause 6: Defect severity</h3>
<blockquote><p>Accessibility defects shall be classified as follows. <strong>Critical:</strong> prevents a user of assistive technology, or a keyboard-only user, from completing a core task. <strong>Serious:</strong> makes a core task very difficult, or blocks a secondary task. <strong>Moderate:</strong> causes difficulty but a workaround exists. <strong>Minor:</strong> a failure of the Accessibility Standard with little effect on task completion. Where the Parties disagree on severity, the Customer&rsquo;s independent tester shall decide.</p></blockquote>
<p><strong>In plain terms:</strong> shared definitions stop arguments about what &quot;must fix before launch&quot; means. Our guide to <Link href="/guides/accessibility-audit-report#how-severity-should-work">audit reports</Link> explains how severity should be judged in context.</p>
<h3 id="clause-7-acceptance-criteria">Clause 7: Acceptance criteria</h3>
<blockquote><p>The Website shall not be accepted, and the [final / milestone] payment shall not become due, until: (a) the Supplier has delivered the ACR; (b) acceptance testing by the Customer or its appointed independent tester finds no Critical or Serious accessibility defects; and (c) all Moderate and Minor defects are listed in a remediation plan with dates agreed by the Customer. The Customer may carry out or commission acceptance testing at any time before acceptance.</p></blockquote>
<p><strong>In plain terms:</strong> payment depends on passing a test the agency does not mark itself. This is where an <Link href="/services/accessibility-audits">independent accessibility audit</Link> earns its cost.</p>
<h3 id="clause-8-remediation-at-the-suppliers-cost">Clause 8: Remediation at the Supplier&rsquo;s cost</h3>
<blockquote><p>The Supplier shall correct all accessibility defects in its deliverables at no additional cost to the Customer. Critical defects shall be corrected within [5] working days of notification, Serious defects within [10] working days, and Moderate and Minor defects within [30] working days or as set out in the agreed remediation plan. Corrected items shall be retested by the Supplier and are subject to the Customer&rsquo;s retest.</p></blockquote>
<p><strong>In plain terms:</strong> fixing what the agency got wrong is part of the price, not a change request.</p>
<ul><li><strong>US federal:</strong> this mirrors Section508.gov sample language that non-conforming items be repaired or replaced &quot;at no cost to the agency&quot; (<a href="https://section508.gov/buy/define-accessibility-criteria" rel="noopener">Section508.gov</a>).</li></ul>
<h3 id="clause-9-warranty">Clause 9: Warranty</h3>
<blockquote><p>For [12] months after acceptance, the Supplier warrants that the deliverables conform to the Accessibility Standard. Any accessibility defect in the Supplier&rsquo;s deliverables found during this period shall be corrected under Clause 8 at no cost to the Customer, whether found by the Customer, a user, a regulator, or an auditor.</p></blockquote>
<p><strong>In plain terms:</strong> problems often surface after launch. A warranty keeps the agency responsible for its own work.</p>
<h3 id="clause-10-content-management-system-and-authoring">Clause 10: Content management system and authoring</h3>
<blockquote><p>The content management system and any editing tools delivered shall: (a) be usable by editors with disabilities; (b) produce accessible output by default; and (c) support editors to create accessible content, including required alternative text fields for images, heading and list controls, accessible table markup, link text guidance, and warnings for common errors. The Supplier shall use the Authoring Tool Accessibility Guidelines (ATAG) 2.0, in particular Part B, as the reference for (b) and (c). Templates and components shall not allow editors to override accessible structure without a warning.</p></blockquote>
<p><strong>In plain terms:</strong> a site that passes at launch can fail a month later if the CMS makes inaccessible content easy. ATAG 2.0 is a W3C Recommendation; Part B covers helping authors produce accessible content (<a href="https://www.w3.org/TR/ATAG20/" rel="noopener">W3C</a>).</p>
<h3 id="clause-11-training-and-handover">Clause 11: Training and handover</h3>
<blockquote><p>At handover the Supplier shall provide: (a) editor guidance covering how to publish accessible content in the delivered CMS; (b) component documentation recording the accessibility behaviour of each component, including keyboard interaction and ARIA use; (c) a live training session of at least [two] hours for the Customer&rsquo;s editors; and (d) the test records and ACR described in Clauses 4 and 5.</p></blockquote>
<p><strong>In plain terms:</strong> your team keeps the site accessible, so they need the knowledge and the records. <Link href="/services/accessibility-training">Accessibility training</Link> can fill gaps.</p>
<h3 id="clause-12-ongoing-maintenance">Clause 12: Ongoing maintenance</h3>
<blockquote><p>Where the Supplier provides support, hosting or further development after acceptance, the Supplier shall not reduce the Website&rsquo;s level of conformance with the Accessibility Standard. New features, updates, plug-in upgrades and replacements are subject to Clauses 4 to 8. The Supplier shall carry out an accessibility review of the Website at least [annually] and report the results to the Customer.</p></blockquote>
<p><strong>In plain terms:</strong> a support contract should not quietly undo the work you paid for.</p>
<ul><li><strong>US federal:</strong> Section508.gov has matching sample language for maintenance, hosting and upgrades (<a href="https://section508.gov/buy/define-accessibility-criteria" rel="noopener">Section508.gov</a>).</li><li><strong>UK public body:</strong> GOV.UK recommends building regular accessibility reviews into contracts (<a href="https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps" rel="noopener">GOV.UK</a>).</li></ul>
<h2 id="other-model-language-worth-reading">Other model language worth reading</h2>
<p>US federal buyers can generate Section 508 solicitation language with GSA&rsquo;s <a href="https://www.section508.gov/tools/list-of-art-requirements/" rel="noopener">Accessibility Requirements Tool (ART)</a>. W3C WAI keeps a <a href="https://www.w3.org/WAI/EO/wiki/Procurement_Resources" rel="noopener">community wiki of procurement examples</a>, which W3C notes are not endorsements or legal advice.</p>
<h2 id="questions-to-ask-agencies-when-shortlisting">Questions to ask agencies when shortlisting</h2>
<ol><li>Show us an accessibility report from a recent project. How did you test?</li><li>Which screen readers do you test with, and who does it?</li><li>How do you test designs before development starts?</li><li>Which components in your usual stack have known accessibility problems, and how do you handle them?</li><li>How do you choose third-party plug-ins, and what happens when one fails?</li><li>What does your accessibility warranty cover, and for how long?</li><li>Will you accept independent acceptance testing tied to payment?</li></ol>
<h3 id="red-flags-in-their-answers">Red flags in their answers</h3>
<ul><li><strong>They propose an overlay or accessibility widget.</strong> Overlays cannot fix problems built into the code. Read our <Link href="/guides/accessibility-overlays">guide to accessibility overlays</Link>. You can check an existing site with our <Link href="/tools/overlay-detector">overlay detector</Link>.</li><li><strong>&quot;We use an automated checker.&quot;</strong> Automated tools are a useful first pass. They are not a test method on their own.</li><li><strong>&quot;Our theme is already accessible.&quot;</strong> Components can pass alone and fail with your content.</li><li><strong>No named person who owns accessibility testing.</strong></li><li><strong>They refuse independent acceptance testing.</strong></li><li><strong>Accessibility is an optional extra in the quote.</strong> It belongs in the build.</li></ul>
<h2 id="budgeting-for-accessibility">Budgeting for accessibility</h2>
<p>Budget two lines. First, accessibility work inside the agency&rsquo;s price: design annotation, testing and fixes. Second, independent testing on your side: a design review before build, and an audit before acceptance with at least one retest. Costs depend on the number of templates, user journeys and documents. Our <Link href="/guides/accessibility-audit-cost">accessibility audit cost guide</Link> explains what drives the price. Our own <Link href="/services/accessibility-audits">audit packages</Link> and <Link href="/services/design-reviews">design review packages</Link> are priced as fixed projects, and the audit packages include verification retests, which suits acceptance testing.</p>
<h2 id="sources">Sources</h2>
<ul><li>W3C, Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation 12 December 2024: <a href="https://www.w3.org/TR/WCAG22/" rel="noopener" className="break-all">https://www.w3.org/TR/WCAG22/</a></li><li>W3C, Authoring Tool Accessibility Guidelines (ATAG) 2.0, W3C Recommendation 24 September 2015: <a href="https://www.w3.org/TR/ATAG20/" rel="noopener" className="break-all">https://www.w3.org/TR/ATAG20/</a></li><li>W3C WAI, Procurement Resources (community wiki): <a href="https://www.w3.org/WAI/EO/wiki/Procurement_Resources" rel="noopener" className="break-all">https://www.w3.org/WAI/EO/wiki/Procurement_Resources</a></li><li>GSA, Section508.gov, Define accessibility criteria (sample clauses): <a href="https://section508.gov/buy/define-accessibility-criteria" rel="noopener" className="break-all">https://section508.gov/buy/define-accessibility-criteria</a></li><li>GSA, Section508.gov, List of ART requirements: <a href="https://www.section508.gov/tools/list-of-art-requirements/" rel="noopener" className="break-all">https://www.section508.gov/tools/list-of-art-requirements/</a></li><li>GSA, Section508.gov, ART contract language template: <a href="https://assets.section508.gov/assets/files/ART%20Contract%20Language%20Template.pdf" rel="noopener" className="break-all">https://assets.section508.gov/assets/files/ART%20Contract%20Language%20Template.pdf</a></li><li>GSA, Section508.gov, Laws and policies: <a href="https://www.section508.gov/manage/laws-and-policies/" rel="noopener" className="break-all">https://www.section508.gov/manage/laws-and-policies/</a></li><li>US DOJ, Guidance on Web Accessibility and the ADA (18 March 2022): <a href="https://www.ada.gov/resources/web-guidance/" rel="noopener" className="break-all">https://www.ada.gov/resources/web-guidance/</a></li><li>Federal Register, Extension of compliance dates (ADA Title II web rule), 20 April 2026: <a href="https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web" rel="noopener" className="break-all">https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web</a></li><li>GOV.UK, Understanding accessibility requirements for public sector bodies: <a href="https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps" rel="noopener" className="break-all">https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps</a></li><li>legislation.gov.uk, Procurement Act 2023, section 56: <a href="https://www.legislation.gov.uk/ukpga/2023/54/section/56" rel="noopener" className="break-all">https://www.legislation.gov.uk/ukpga/2023/54/section/56</a></li><li>GOV.UK, Procurement Act 2023 guidance: technical specifications: <a href="https://www.gov.uk/government/publications/procurement-act-2023-guidance-documents-define-phase/guidance-technical-specifications-html" rel="noopener" className="break-all">https://www.gov.uk/government/publications/procurement-act-2023-guidance-documents-define-phase/guidance-technical-specifications-html</a></li><li>legislation.gov.uk, Equality Act 2010, section 20: <a href="https://www.legislation.gov.uk/ukpga/2010/15/section/20" rel="noopener" className="break-all">https://www.legislation.gov.uk/ukpga/2010/15/section/20</a></li><li>EUR-Lex, Directive 2014/24/EU (public procurement), Article 42: <a href="https://eur-lex.europa.eu/eli/dir/2014/24/oj" rel="noopener" className="break-all">https://eur-lex.europa.eu/eli/dir/2014/24/oj</a> (retained UK copy of Article 42: <a href="https://www.legislation.gov.uk/eudr/2014/24/article/42/2018-01-01/data.htm" rel="noopener" className="break-all">https://www.legislation.gov.uk/eudr/2014/24/article/42/2018-01-01/data.htm</a>)</li><li>EUR-Lex, Directive (EU) 2019/882 (European Accessibility Act), Articles 24 and 31: <a href="https://eur-lex.europa.eu/eli/dir/2019/882/oj" rel="noopener" className="break-all">https://eur-lex.europa.eu/eli/dir/2019/882/oj</a></li><li>Irish Statute Book, S.I. No. 636 of 2023: <a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener" className="break-all">https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print</a></li><li>Government of Canada, Accessibility procurement language pattern: <a href="https://gccatalogue.alpha.canada.ca/patterns/accessibilityprocurement-EN.html" rel="noopener" className="break-all">https://gccatalogue.alpha.canada.ca/patterns/accessibilityprocurement-EN.html</a></li><li>NDA Ireland, EN 301 549 published: <a href="https://nda.ie/news/en301549-published" rel="noopener" className="break-all">https://nda.ie/news/en301549-published</a></li><li>Accessibility.build, EN 301 549 v4.1.1 guide (citation status): /compliance/en-301-549-v4</li></ul>
    </GuideShell>
  )
}
