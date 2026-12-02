# DRAFT: Accessibility in a website redesign brief or RFP

| Field | Value |
|---|---|
| Proposed URL | /guides/accessibility-rfp-clauses |
| SEO title (57 chars) | Accessibility Clauses for a Website Redesign Brief or RFP |
| Meta description (150 chars) | What to put in a website redesign brief or RFP for accessibility, with copyable clauses for the US, UK and EU, agency questions and acceptance tests. |
| Target queries | accessibility RFP clauses; website redesign RFP accessibility; accessibility contract language; WCAG requirements in RFP; accessibility procurement clauses UK; EN 301 549 tender requirements; accessibility acceptance criteria website |
| Status | Draft, researched 2 December 2026. Not legal advice. See "Verify before publishing". |

---

# What to put in a website redesign brief or RFP for accessibility

## Short answer

Name one standard: WCAG 2.2 Level AA. Say what it covers, including documents and third-party tools. Require evidence: manual keyboard and screen reader testing, automated checks, and a conformance report at handover. Tie payment to acceptance testing that you or an independent tester run. Make the agency fix defects at its own cost, under a warranty. Ask for a CMS that helps editors publish accessible content, and for training at handover.

The clauses below are a starting point to adapt with your legal and procurement teams. This page is not legal advice.

## Why the brief matters more than the build

A line such as "the site must be accessible" gives you nothing to enforce. Agencies read it, price it and test it differently. And you keep the legal responsibility when you outsource: UK guidance says you are still responsible "even if you've outsourced your website to a supplier" ([GOV.UK](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps)). The contract is how you pass the work, and the cost of mistakes, to the agency.

## Which standard and law to name

| Where you are | Who you are | What applies | What to require |
|---|---|---|---|
| United States | Federal agency | Section 508. The Revised 508 Standards were harmonised with WCAG 2.0 ([Section508.gov](https://www.section508.gov/manage/laws-and-policies/)). | WCAG 2.2 AA, plus "and the Revised 508 Standards" |
| United States | State or local government | ADA Title II rule adopting WCAG 2.1 AA. Compliance dates are 26 April 2027 and 26 April 2028 after a 2026 extension ([Federal Register](https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web)). | WCAG 2.2 AA |
| United States | Business or non-profit open to the public | ADA Title III. The Department of Justice has no regulation with detailed technical standards and calls WCAG "helpful guidance" ([ADA.gov](https://www.ada.gov/resources/web-guidance/)). | WCAG 2.2 AA |
| United Kingdom | Public sector body | Public Sector Bodies Accessibility Regulations 2018. GOV.UK says sites must meet WCAG 2.2 AA ([GOV.UK](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps)). | WCAG 2.2 AA |
| United Kingdom | Any organisation providing services | Equality Act 2010 duty to make reasonable adjustments ([legislation.gov.uk](https://www.legislation.gov.uk/ukpga/2010/15/section/20)). No technical standard is named. | WCAG 2.2 AA |
| EU and Ireland | Public sector body | Web Accessibility Directive (EU) 2016/2102. EN 301 549 V3.2.1 is the edition cited under it ([EN 301 549 v4 guide](/compliance/en-301-549-v4)). | EN 301 549, which includes WCAG AA |
| EU and Ireland | Private seller of in-scope products or services, such as e-commerce or banking | European Accessibility Act, Directive (EU) 2019/882, applied from 28 June 2025 ([EUR-Lex](https://eur-lex.europa.eu/eli/dir/2019/882/oj)). In Ireland, S.I. No. 636 of 2023 ([Irish Statute Book](https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print)). | WCAG 2.2 AA, with EN 301 549 named for conformity evidence |

**Why WCAG 2.2 AA everywhere.** WCAG 2.2 is the current W3C Recommendation, dated 12 December 2024 ([W3C](https://www.w3.org/TR/WCAG22/)). W3C states that content which conforms to WCAG 2.2 also conforms to WCAG 2.0 and 2.1 ([W3C](https://www.w3.org/TR/WCAG22/)). So one requirement covers Section 508, the Title II rule and the UK regulations. WCAG 2.2 removed 4.1.1 Parsing, so a policy that requires 2.0 or 2.1 may still need it reported ([W3C](https://www.w3.org/TR/WCAG22/)).

**When to name EN 301 549.** EN 301 549 is the European standard for ICT accessibility, and its web chapter incorporates WCAG. Name it if you are an EU public body or sell products or services covered by the EAA. Version 4.1.1, published on 2 September 2026, includes WCAG 2.2, but on our last check it was not yet cited in the Official Journal of the EU. Until it is, V3.2.1 remains the cited edition for public bodies, and no edition is cited under the EAA ([our EN 301 549 v4 guide](/compliance/en-301-549-v4)). The clause below handles this by naming "the edition currently cited in the Official Journal".

**EU public tenders.** The EU public procurement directive requires that technical specifications for anything used by people take account of accessibility for persons with disabilities, except in duly justified cases. Where EU law sets mandatory accessibility requirements, specifications must refer to them (Directive 2014/24/EU, Article 42(1), [EUR-Lex](https://eur-lex.europa.eu/eli/dir/2014/24/oj)). The EAA states that its Annex I requirements count as mandatory requirements for that purpose (Directive (EU) 2019/882, Article 24, [EUR-Lex](https://eur-lex.europa.eu/eli/dir/2019/882/oj)).

**UK public tenders.** The Procurement Act 2023 does not mention accessibility or disability in its technical specifications section ([legislation.gov.uk, section 56](https://www.legislation.gov.uk/ukpga/2023/54/section/56)). Government guidance on the Act says specifications still need to take account of disabled people's needs, through the public sector equality duty in section 149 of the Equality Act 2010 ([GOV.UK](https://www.gov.uk/government/publications/procurement-act-2023-guidance-documents-define-phase/guidance-technical-specifications-html)). So you must write accessibility into the specification yourself.

## The six things your brief must say

1. **The standard.** WCAG 2.2 Level AA, plus EN 301 549 or Section 508 if they apply to you.
2. **The scope.** Every page, template, component, document, video and third-party tool the agency builds, configures or embeds.
3. **The evidence.** How the agency will test, with which assistive technology, and what report you get.
4. **Acceptance.** Who tests before you sign off and pay, and what counts as a pass.
5. **Remediation and warranty.** Who pays to fix defects, how fast, and for how long after launch.
6. **The authoring side.** A CMS that helps editors create accessible content, plus training and documentation at handover.

## Copyable clauses

Replace the text in square brackets. Where the US, UK and EU wording differs, a note follows the clause.

### Clause 1: Accessibility standard

> The Supplier shall design, build and deliver the Website so that it conforms to the Web Content Accessibility Guidelines (WCAG) 2.2, Level A and Level AA success criteria, published by the World Wide Web Consortium (W3C) ("the Accessibility Standard"). Where a later W3C Recommendation of WCAG is published during the Contract, the Parties shall agree in writing whether it applies to work not yet delivered.

**In plain terms:** one named, versioned standard that both sides can test against.

- **US federal:** add "and the Revised Section 508 Standards (36 CFR Part 1194)".
- **EU public body or EAA-covered seller:** add "and the requirements of EN 301 549 applicable to web content and software, in the edition currently cited in the Official Journal of the European Union at the date of acceptance".
- **UK public body:** add "so that the Customer can meet its obligations under the Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018".

### Clause 2: Scope

> The Accessibility Standard applies to all deliverables under this Contract, including: page templates and components; all content states (including error, empty, loading and modal states); forms and user journeys; responsive layouts at all supported screen sizes; documents the Supplier creates or converts, including PDF files; audio and video the Supplier produces; and any third-party component, plug-in, widget or embedded service that the Supplier selects, configures or recommends. Where a third-party product cannot conform, the Supplier shall notify the Customer in writing before using it, describe the gaps, and propose an accessible alternative.

**In plain terms:** nothing escapes the standard because it is a plug-in or a PDF. Chat widgets, booking tools and cookie banners often fail.

- **UK public body:** third-party content is exempt only if you neither paid for nor developed it ([GOV.UK](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps)). See also our [PDF accessibility guide](/guides/pdf-accessibility).

### Clause 3: Design stage review

> Before development begins, the Supplier shall provide designs annotated for accessibility, covering at minimum heading structure, focus order, keyboard interaction, accessible names for controls, colour contrast, target sizes, and error messaging. The Customer may have the designs reviewed by an independent accessibility reviewer. The Supplier shall address findings rated Critical or Serious before development of the affected screens.

**In plain terms:** catch problems in the design file, where fixing them costs least. An [independent design review](/services/design-reviews) fits here.

### Clause 4: Testing and evidence

> The Supplier shall test all deliverables against the Accessibility Standard throughout the project using: (a) automated testing tools; (b) manual testing of every success criterion; (c) keyboard-only testing of all user journeys; and (d) testing with at least [two] screen reader and browser combinations agreed with the Customer, such as [NVDA with Firefox or Chrome on Windows] and [VoiceOver with Safari on iOS]. The Supplier shall keep records of the tests performed, the tools and versions used, and the results, and shall provide them to the Customer on request.

**In plain terms:** automated tools find only part of the problem. Our guide to [automated versus manual testing](/guides/automated-vs-manual-accessibility-testing) explains the gap.

- **US federal:** Section508.gov sample language also requires the contractor to test and validate conformance and keep records of testing ([Section508.gov](https://section508.gov/buy/define-accessibility-criteria)).

### Clause 5: Conformance report at handover

> Before acceptance, the Supplier shall deliver an Accessibility Conformance Report (ACR) for the Website, using the latest version of the VPAT template for [WCAG / Section 508 / EN 301 549], stating for each success criterion whether it is Supported, Partially Supported or Not Supported, with remarks explaining any gaps. The ACR shall describe the test methods and the sample of pages tested.

**In plain terms:** a written, criterion-by-criterion statement you can check, and later use for your own accessibility statement. See our [VPAT and ACR guide](/guides/vpat-accessibility-conformance-report).

- **US federal:** Section508.gov's sample acceptance language asks for an ACR based on the latest VPAT before acceptance ([Section508.gov](https://section508.gov/buy/define-accessibility-criteria)).
- **UK and EU:** the ACR feeds the accessibility statement your regulations require. Use the EN 301 549 edition of the VPAT for EU work. Canada's federal model language also asks for an ACR prepared by a third party or qualified in-house expert ([GC Catalogue](https://gccatalogue.alpha.canada.ca/patterns/accessibilityprocurement-EN.html)).

### Clause 6: Defect severity

> Accessibility defects shall be classified as follows. **Critical:** prevents a user of assistive technology, or a keyboard-only user, from completing a core task. **Serious:** makes a core task very difficult, or blocks a secondary task. **Moderate:** causes difficulty but a workaround exists. **Minor:** a failure of the Accessibility Standard with little effect on task completion. Where the Parties disagree on severity, the Customer's independent tester shall decide.

**In plain terms:** shared definitions stop arguments about what "must fix before launch" means.

### Clause 7: Acceptance criteria

> The Website shall not be accepted, and the [final / milestone] payment shall not become due, until: (a) the Supplier has delivered the ACR; (b) acceptance testing by the Customer or its appointed independent tester finds no Critical or Serious accessibility defects; and (c) all Moderate and Minor defects are listed in a remediation plan with dates agreed by the Customer. The Customer may carry out or commission acceptance testing at any time before acceptance.

**In plain terms:** payment depends on passing a test the agency does not mark itself. This is where an [independent accessibility audit](/services/accessibility-audits) earns its cost.

### Clause 8: Remediation at the Supplier's cost

> The Supplier shall correct all accessibility defects in its deliverables at no additional cost to the Customer. Critical defects shall be corrected within [5] working days of notification, Serious defects within [10] working days, and Moderate and Minor defects within [30] working days or as set out in the agreed remediation plan. Corrected items shall be retested by the Supplier and are subject to the Customer's retest.

**In plain terms:** fixing what the agency got wrong is part of the price, not a change request.

- **US federal:** this mirrors Section508.gov sample language that non-conforming items be repaired or replaced "at no cost to the agency" ([Section508.gov](https://section508.gov/buy/define-accessibility-criteria)).

### Clause 9: Warranty

> For [12] months after acceptance, the Supplier warrants that the deliverables conform to the Accessibility Standard. Any accessibility defect in the Supplier's deliverables found during this period shall be corrected under Clause 8 at no cost to the Customer, whether found by the Customer, a user, a regulator, or an auditor.

**In plain terms:** problems often surface after launch. A warranty keeps the agency responsible for its own work.

### Clause 10: Content management system and authoring

> The content management system and any editing tools delivered shall: (a) be usable by editors with disabilities; (b) produce accessible output by default; and (c) support editors to create accessible content, including required alternative text fields for images, heading and list controls, accessible table markup, link text guidance, and warnings for common errors. The Supplier shall use the Authoring Tool Accessibility Guidelines (ATAG) 2.0, in particular Part B, as the reference for (b) and (c). Templates and components shall not allow editors to override accessible structure without a warning.

**In plain terms:** a site that passes at launch can fail a month later if the CMS makes inaccessible content easy. ATAG 2.0 is a W3C Recommendation; Part B covers helping authors produce accessible content ([W3C](https://www.w3.org/TR/ATAG20/)).

### Clause 11: Training and handover

> At handover the Supplier shall provide: (a) editor guidance covering how to publish accessible content in the delivered CMS; (b) component documentation recording the accessibility behaviour of each component, including keyboard interaction and ARIA use; (c) a live training session of at least [two] hours for the Customer's editors; and (d) the test records and ACR described in Clauses 4 and 5.

**In plain terms:** your team keeps the site accessible, so they need the knowledge and the records. [Accessibility training](/services/accessibility-training) can fill gaps.

### Clause 12: Ongoing maintenance

> Where the Supplier provides support, hosting or further development after acceptance, the Supplier shall not reduce the Website's level of conformance with the Accessibility Standard. New features, updates, plug-in upgrades and replacements are subject to Clauses 4 to 8. The Supplier shall carry out an accessibility review of the Website at least [annually] and report the results to the Customer.

**In plain terms:** a support contract should not quietly undo the work you paid for.

- **US federal:** Section508.gov has matching sample language for maintenance, hosting and upgrades ([Section508.gov](https://section508.gov/buy/define-accessibility-criteria)).
- **UK public body:** GOV.UK recommends building regular accessibility reviews into contracts ([GOV.UK](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps)).

## Other model language worth reading

US federal buyers can generate Section 508 solicitation language with GSA's [Accessibility Requirements Tool (ART)](https://www.section508.gov/tools/list-of-art-requirements/). W3C WAI keeps a [community wiki of procurement examples](https://www.w3.org/WAI/EO/wiki/Procurement_Resources), which W3C notes are not endorsements or legal advice.

## Questions to ask agencies when shortlisting

1. Show us an accessibility report from a recent project. How did you test?
2. Which screen readers do you test with, and who does it?
3. How do you test designs before development starts?
4. Which components in your usual stack have known accessibility problems, and how do you handle them?
5. How do you choose third-party plug-ins, and what happens when one fails?
6. What does your accessibility warranty cover, and for how long?
7. Will you accept independent acceptance testing tied to payment?

### Red flags in their answers

- **They propose an overlay or accessibility widget.** Overlays cannot fix problems built into the code. Read our [guide to accessibility overlays](/guides/accessibility-overlays). You can check an existing site with our [overlay detector](/tools/overlay-detector).
- **"We use an automated checker."** Automated tools are a useful first pass. They are not a test method on their own.
- **"Our theme is already accessible."** Components can pass alone and fail with your content.
- **No named person who owns accessibility testing.**
- **They refuse independent acceptance testing.**
- **Accessibility is an optional extra in the quote.** It belongs in the build.

## Budgeting for accessibility

Budget two lines. First, accessibility work inside the agency's price: design annotation, testing and fixes. Second, independent testing on your side: a design review before build, and an audit before acceptance with at least one retest. Costs depend on the number of templates, user journeys and documents. Our [accessibility audit cost guide](/guides/accessibility-audit-cost) explains what drives the price. Our own [audit packages](/services/accessibility-audits) and [design review packages](/services/design-reviews) are priced as fixed projects, and the audit packages include verification retests, which suits acceptance testing.

## Frequently asked questions

### Should I require WCAG 2.1 or WCAG 2.2?

Require WCAG 2.2 Level AA. It is the current W3C Recommendation, and W3C states that content conforming to WCAG 2.2 also conforms to 2.1 and 2.0 ([W3C](https://www.w3.org/TR/WCAG22/)). If a law you follow names 2.1, as the US Title II rule does, meeting 2.2 covers it. Ask for 4.1.1 Parsing to be reported if your policy still requires it.

### Do I need EN 301 549 if I am in the UK?

Not usually. UK public bodies are told to meet WCAG 2.2 AA ([GOV.UK](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps)). If you also sell into the EU and your products or services fall under the European Accessibility Act, name EN 301 549 for that work. Our [EAA guide](/compliance/eaa) explains who is covered.

### Can the agency's own testing count as acceptance?

It can, but then the builders mark their own work. An independent tester gives you evidence the agency cannot dispute, and a record you can show a regulator. Clause 7 lets you choose.

### What if a third-party tool we need is not accessible?

Clause 2 makes the agency tell you first. Ask the vendor for its ACR, choose an alternative, or accept the risk and record it in your [accessibility statement](/guides/how-to-write-an-accessibility-statement).

### Does this apply to a small charity or university site?

Yes. Size changes the testing effort, not the clauses. Many UK universities fall under the 2018 regulations, and charities providing services have Equality Act 2010 duties. See our [UK compliance guide](/compliance/uk).

---

## Sources

- W3C, Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation 12 December 2024: https://www.w3.org/TR/WCAG22/
- W3C, Authoring Tool Accessibility Guidelines (ATAG) 2.0, W3C Recommendation 24 September 2015: https://www.w3.org/TR/ATAG20/
- W3C WAI, Procurement Resources (community wiki): https://www.w3.org/WAI/EO/wiki/Procurement_Resources
- GSA, Section508.gov, Define accessibility criteria (sample clauses): https://section508.gov/buy/define-accessibility-criteria
- GSA, Section508.gov, List of ART requirements: https://www.section508.gov/tools/list-of-art-requirements/
- GSA, Section508.gov, ART contract language template: https://assets.section508.gov/assets/files/ART%20Contract%20Language%20Template.pdf
- GSA, Section508.gov, Laws and policies: https://www.section508.gov/manage/laws-and-policies/
- US DOJ, Guidance on Web Accessibility and the ADA (18 March 2022): https://www.ada.gov/resources/web-guidance/
- Federal Register, Extension of compliance dates (ADA Title II web rule), 20 April 2026: https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web
- GOV.UK, Understanding accessibility requirements for public sector bodies: https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps
- legislation.gov.uk, Procurement Act 2023, section 56: https://www.legislation.gov.uk/ukpga/2023/54/section/56
- GOV.UK, Procurement Act 2023 guidance: technical specifications: https://www.gov.uk/government/publications/procurement-act-2023-guidance-documents-define-phase/guidance-technical-specifications-html
- legislation.gov.uk, Equality Act 2010, section 20: https://www.legislation.gov.uk/ukpga/2010/15/section/20
- EUR-Lex, Directive 2014/24/EU (public procurement), Article 42: https://eur-lex.europa.eu/eli/dir/2014/24/oj (retained UK copy of Article 42: https://www.legislation.gov.uk/eudr/2014/24/article/42/2018-01-01/data.htm)
- EUR-Lex, Directive (EU) 2019/882 (European Accessibility Act), Articles 24 and 31: https://eur-lex.europa.eu/eli/dir/2019/882/oj
- Irish Statute Book, S.I. No. 636 of 2023: https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print
- Government of Canada, Accessibility procurement language pattern: https://gccatalogue.alpha.canada.ca/patterns/accessibilityprocurement-EN.html
- NDA Ireland, EN 301 549 published: https://nda.ie/news/en301549-published
- Accessibility.build, EN 301 549 v4.1.1 guide (citation status): /compliance/en-301-549-v4

## Verify before publishing

1. **EN 301 549 V4.1.1 citation.** Not cited as of our 11 November 2026 check, and no citation found in a web search on 2 December 2026. NDA expected 16 December 2026. If cited before publishing, update the "When to name EN 301 549" paragraph, the table row and Clause 1's EU note, following docs/en-301-549-citation-day.md.
2. **ADA.gov web guidance.** The 2022 guidance page was live on 2 December 2026. Confirm it has not been withdrawn or replaced.
3. **Title II dates.** 26 April 2027 and 26 April 2028 come from lib/title-ii/data.ts. Recheck against the Federal Register before publishing.
4. **WCAG 2.2 first publication.** The TR page shows the 12 December 2024 edition. The first 2.2 Recommendation was October 2023 (GOV.UK's history notes a 5 October 2023 update for the new criteria). Do not add the 2023 date without checking the W3C history page.
5. **Directive 2014/24/EU Article 42 wording.** EUR-Lex did not render for the fetch tool; wording was checked against the legislation.gov.uk retained copy. Confirm against EUR-Lex.
6. **EAA Article 24 and Article 31.** Article 24 content was confirmed via the legislation.gov.uk copy of 2019/882; the 28 June 2025 application date is from repo data. Confirm both on EUR-Lex.
7. **Equality Act section 20 link.** Not fetched in this session; standard citation for the reasonable adjustments duty. Consider also linking section 29 (services).
8. **GSA ART template.** The PDF template was not opened. Check it is still at that address and matches the description.
9. **UK regulations name.** Clause 1's UK note uses the full title "Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018". Confirm on legislation.gov.uk (SI 2018/952).
10. **Internal links.** All routes exist under app/ as of 2 December 2026: /compliance/en-301-549-v4, /compliance/eaa, /compliance/uk, /guides/pdf-accessibility, /guides/automated-vs-manual-accessibility-testing, /guides/vpat-accessibility-conformance-report, /guides/accessibility-overlays, /guides/accessibility-audit-cost, /guides/how-to-write-an-accessibility-statement, /tools/overlay-detector, /services/accessibility-audits, /services/design-reviews, /services/accessibility-training.
11. **Service claims.** "Priced as fixed projects" and "audit packages include verification retests" come from lib/service-pricing.ts. Recheck if pricing changes.
12. **Style pass.** Check for em dashes and en dashes before publishing; none were used in this draft.
