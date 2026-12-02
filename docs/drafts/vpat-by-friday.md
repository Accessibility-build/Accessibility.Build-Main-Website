---
status: DRAFT (not published, not committed)
proposed_url: /guides/vpat-request-deadline
seo_title: "Customer Asked for a VPAT? What to Do This Week"   # 47 characters
meta_description: "A buyer wants your VPAT or accessibility questionnaire by Friday. What to send this week, how to fill in an honest ACR, and what to avoid."   # 139 characters
target_queries:
  - customer asked for a vpat
  - vpat request from customer
  - how fast can i get a vpat
  - need a vpat for a contract
  - accessibility questionnaire vendor
  - vpat deadline
  - how to fill out a vpat
  - partially supports vpat
  - accessibility roadmap for vpat
related_page_not_to_duplicate: /guides/vpat-accessibility-conformance-report
research_date: 2 December 2026
---

# Your customer asked for a VPAT by Friday: what to do

A deal is nearly done. Then procurement sends one more email: "Please provide your VPAT and complete the attached accessibility questionnaire by Friday." You do not have a VPAT. You may not know what one is.

This guide is about the next few days. If you want the background on what a VPAT and an Accessibility Conformance Report are, read the [VPAT and ACR guide](/guides/vpat-accessibility-conformance-report) first. Here we cover what to send, what can honestly be done in two days, two weeks or six weeks, and what not to do under pressure.

## The short answer

You cannot produce a credible Accessibility Conformance Report (ACR) from nothing by Friday. An ACR is a filled-in VPAT, and every answer in it is supposed to rest on testing. What you can do by Friday is reply with a clear, honest status: what you know, when the full report will arrive, who the buyer can talk to, and what you are already fixing.

Most buyers are not expecting perfection. They are expecting a report they can trust and a plan for the gaps. Federal guidance says a product that only partly conforms can still be considered and compared with similar products ([Section508.gov ACR FAQ](https://www.section508.gov/sell/acr-vpat-faq/)). A rushed report that claims everything works is a bigger problem than an honest one with gaps.

## What the buyer actually needs

Read the request carefully before you do anything else. It usually tells you three things.

**Which edition they want.** ITI, the industry body that publishes the template, offers four editions of the current version, VPAT 2.5Rev, released in April 2025 ([ITI](https://www.itic.org/policy/accessibility/vpat)):

| Edition | Covers | Usually asked for by |
|---|---|---|
| WCAG | WCAG 2.0, 2.1 and 2.2 | Commercial and enterprise buyers |
| Revised Section 508 | US federal ICT standards | US federal agencies and their contractors |
| EU | EN 301 549, the European standard | European public-sector buyers |
| INT | All three | Vendors selling across markets |

US federal buyers need the 508 or INT edition, because only those cover all the Revised 508 requirements ([Section508.gov](https://www.section508.gov/sell/how-to-create-acr-with-vpat/)). If the buyer does not say, ask. Producing the wrong edition wastes your week.

**Which standard they measure against.** The Revised Section 508 Standards (36 CFR part 1194) adopt WCAG 2.0 Level A and AA for web content and software ([US Access Board](https://www.access-board.gov/ict/)). US state and local governments are now working to WCAG 2.1 AA under the Justice Department's Title II rule ([28 CFR 35.200](https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H/section-35.200)), so a city or state university may ask about 2.1. Our [Title II hub](/compliance/title-ii) has the dates. Many commercial buyers now ask for WCAG 2.2 AA.

**Whether there is a questionnaire as well.** Universities often send the HECVAT, a shared vendor assessment spreadsheet maintained in the higher-education community. The accessibility questions added to it in 2021 asked, among other things, whether a VPAT or ACR has been created or updated within the past year, whether a third-party expert has audited the most recent version, whether you can provide a detailed accessibility roadmap with delivery timelines, whether every function works with a keyboard alone, and who your accessibility contact is ([Shachmut, AHG 2022 handout](https://accessinghigherground.org/wp/wp-content/uploads/2022/04/QuestionsforAccessibleProcurement-HECVAT-AHG-22-Handout-KyleShachmut.pdf)). Question numbers may differ in the current edition, but expect those themes in any questionnaire.

Notice what is being tested there. It is not only conformance. Buyers want to know whether you have a process, a named contact and a plan.

## A realistic timeline

| Time available | What you can honestly deliver |
|---|---|
| **By Friday (2 to 3 days)** | A holding reply with a date for the ACR. A named accessibility contact. Honest answers to the questionnaire, including "no" where the answer is no. A short summary of any testing you already have. |
| **About 2 weeks** | An ACR, if you already hold recent audit evidence for the current version. Or a focused audit of a small product area. A written accessibility roadmap. |
| **4 to 6 weeks** | A manual audit of the journeys the buyer will use, followed by an ACR built on that evidence, with remarks and a roadmap for every gap. |

A free automated scan, such as our [URL accessibility auditor](/tools/url-accessibility-auditor), is useful in the first two days to see how big the problem is. It is not an ACR. Automated tools cannot judge most criteria on their own, which is why ITI asks every report to describe its evaluation methods. Our guide to [automated and manual testing](/guides/automated-vs-manual-accessibility-testing) explains the gap.

### What to send by Friday

A holding reply works when it is specific. Something like:

> We have not yet published an Accessibility Conformance Report for [product]. We are commissioning an evaluation against WCAG 2.2 Level AA using the VPAT 2.5Rev [edition] and expect to deliver the ACR by [date]. In the meantime, [name, email] is our accessibility contact. Our completed questionnaire is attached. Known issues and our plan to address them are summarised below.

Then attach whatever evidence you have: a recent audit, a list of known issues, your accessibility statement if you have one. Procurement teams deal with gaps all the time. Silence and vagueness are what stall deals.

## How to fill in the ACR honestly

Each criterion gets one conformance level. ITI's definitions, from the 2.5Rev template, are ([VPAT 2.5Rev WCAG edition](https://www.itic.org/report/vpat-2-5rev-wcag-april-2025/)):

- **Supports:** the product has at least one method that meets the criterion without known defects, or meets it with equivalent facilitation.
- **Partially Supports:** some functionality does not meet the criterion.
- **Does Not Support:** the majority of functionality does not meet the criterion.
- **Not Applicable:** the criterion is not relevant to the product.
- **Not Evaluated:** the product has not been tested against the criterion. ITI allows this only for Level AAA criteria.

That last rule matters under deadline pressure. You cannot mark Level A or AA criteria "Not Evaluated" because you ran out of time. When you report on a level, ITI requires an answer for every criterion at that level. Federal buyers are told to treat "Not Evaluated" as no assurance of accessibility at all ([Section508.gov](https://www.section508.gov/buy/understand-claims/)).

**Partially Supports is normal.** Almost every real product has some. Federal buyers read both Partially Supports and Does Not Support as non-conformance and then look at which criteria are affected and what the impact is ([Section508.gov](https://www.section508.gov/buy/understand-claims/)). A clear Partially Supports with a good remark tells the buyer far more than an unconvincing Supports.

**Remarks do the work.** For Partially Supports and Does Not Support, ITI says the remarks should name the functions or features with issues and explain how they fall short. If a criterion does not apply, explain why. If you offer an accessible alternative, describe it. Compare:

- Weak: "Partially supports. Improvements planned."
- Useful: "Partially Supports. The date picker in Create Invoice cannot be operated by keyboard. Users can type the date into the text field instead. Fix scheduled for release 4.3 (March 2027)."

**Mind the details reviewers check.** ITI's minimum content includes the product name and version, the report date (at least month and year), contact information, the evaluation methods used and the standards covered. The template and name are registered service marks of ITI, so write "VPAT®", and the finished report must itself be accessible. The template is free to use without ITI membership, but deviating from ITI's essential requirements means you may not call the result a VPAT ([ITI](https://www.itic.org/policy/accessibility/vpat)). One more: in the WCAG 2.0 and 2.1 tables, ITI says to answer 4.1.1 Parsing as Supports, following the 2023 errata. It is removed from WCAG 2.2.

## What not to do

**Do not mark Supports everywhere.** A report with every row at Supports and empty remarks is the first thing an experienced reviewer distrusts. Section508.gov tells buyers to verify vendor claims with their own testing where they can, and some agencies and universities do exactly that.

**Do not copy a competitor's ACR.** It describes a different product, so every answer is a guess about yours. ITI also makes the vendor responsible for "the integrity of the data in the report".

**Do not use an overlay vendor's auto-generated VPAT.** An overlay is a script added to a site that claims to fix accessibility automatically. In April 2025 the US Federal Trade Commission finalised an order requiring accessiBe to pay $1 million and barring it from claiming its automated products can make any website WCAG-compliant without evidence to support that claim ([FTC](https://ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million)). A conformance report built on the same kind of claim inherits the same weakness. See our [guide to accessibility overlays](/guides/accessibility-overlays).

**Do not overpromise in the contract.** Accessibility claims in a public contract can carry legal weight. In California, a blind advocate sued the companies that built the state parks reservation website under the California False Claims Act, arguing the contract required an accessible site and the one delivered was not. The case settled in 2023, with the defendants paying a total of $2 million in damages and fees ([Relman Colfax](https://www.relmanlaw.com/news-513)). That case was about contract promises, not a VPAT, and we have not found a reported case turning on a VPAT alone. The general point stands: a written conformance claim given to a public buyer is a statement you may have to defend. This is general information, not legal advice.

## Send an accessibility roadmap with it

The roadmap is what turns "Partially Supports" from a red flag into a managed risk. It does not need to be long. For each known issue, list:

1. The criterion and the feature affected.
2. Who it affects and how badly (for example, "screen reader users cannot complete checkout").
3. The workaround or support you offer in the meantime.
4. A target release or quarter, and an owner.

Add a short paragraph on process: how you test new releases, how users report accessibility problems, and when you will refresh the ACR. Those are the same questions the HECVAT asks. Then keep the dates. A roadmap that slips every quarter does more damage at renewal than having no roadmap at all.

## When to get a third-party evaluation

Self-assessment is allowed. Section508.gov describes vendors as the ones who usually complete their own ACR. Bring in an independent evaluator when:

- The buyer or questionnaire asks whether a third party has audited the product.
- You are selling to US federal, state or university buyers who test claims themselves.
- Nobody on your team has tested with a keyboard and screen reader before.
- The contract value makes a rejected or disputed report expensive.

Whoever does the testing, the order is the same: test first, write second. Our guide on [how to audit a website for accessibility](/guides/how-to-audit-website-accessibility) walks through the method, and the [WCAG 2.2 checklist](/checklists/wcag-2-2) lists the criteria.

## FAQ

### Can I get a VPAT in 48 hours?

You can fill in a template in 48 hours, but not an honest one, unless you already have recent audit evidence for the current version. In two days, send a holding reply with a firm date, a named contact and your questionnaire answers.

### Is "Partially Supports" going to lose me the deal?

Not usually. Federal guidance says partly conforming products can still be considered and compared ([Section508.gov](https://www.section508.gov/sell/acr-vpat-faq/)). Buyers compare vendors, and most products have gaps. Clear remarks and a dated roadmap matter more than a perfect score.

### Can I mark criteria "Not Evaluated" if I run out of time?

Not at Level A or AA. ITI's 2.5Rev template allows "Not Evaluated" only for Level AAA criteria, and every criterion at a level you report on must be answered.

### Does an ACR need to be done by a third party?

No. ITI and Section508.gov both treat the vendor as responsible for the report. Third-party testing is often more credible to buyers, and some questionnaires ask about it directly.

### How often should we update the ACR?

Whenever the product changes materially. Section508.gov says each product change or update may require a new ACR. The 2021 HECVAT accessibility questions asked whether the report had been created or updated within the past year, so treat twelve months as the outside limit.

### Which VPAT edition should I use?

Match it to the buyer: 508 or INT for US federal, EU for European public sector, WCAG for most commercial buyers. If you sell into several markets, the INT edition covers all three standards in one report.

## Need help this week?

If you have audit evidence, the [compliance documentation service](/services/compliance-documentation) turns it into a WCAG-edition ACR with criterion-level remarks ($3,400, two to three weeks once the evidence is accepted, with Section 508 or EN 301 549 editions as a $650 add-on). If you need the roadmap, policy and a reusable questionnaire answer bank first, the Procurement Readiness Pack is $1,600 over two weeks. Accessibility statements start at $450. If there is no recent evidence, an [accessibility audit](/services/accessibility-audits) comes first, from $950 for a small product area. Either way, you can send the buyer a real date by Friday.

---

## Sources

- ITI, VPAT page (current version 2.5Rev, four editions, April 2025; free to all): https://www.itic.org/policy/accessibility/vpat
- ITI, VPAT 2.5Rev WCAG edition (conformance terms, Not Evaluated AAA-only rule, remarks requirements, minimum content, service mark, 4.1.1 note): https://www.itic.org/report/vpat-2-5rev-wcag-april-2025/ (template file: https://www.itic.org/dotAsset/67270ffc-91e8-4812-9481-8067621f24fd.docx)
- ITI edition pages: https://www.itic.org/report/vpat-2-5rev-508-april-2025/ , https://www.itic.org/report/vpat-2-5rev-eu-april-2025/ , https://www.itic.org/report/vpat-2-5rev-int-april-2025/
- Section508.gov, Understand claims (how buyers read conformance levels, independent validation): https://www.section508.gov/buy/understand-claims/
- Section508.gov, ACR and VPAT FAQ (partial conformance can still be considered; updates on product change; purchase may not proceed without an ACR): https://www.section508.gov/sell/acr-vpat-faq/
- Section508.gov, How to create an ACR with a VPAT (508/INT editions for federal; Not Evaluated only in AAA table): https://www.section508.gov/sell/how-to-create-acr-with-vpat/
- Section508.gov, Soliciting and evaluating ACRs course: https://www.section508.gov/training/courses/soliciting-and-evaluating-acrs/
- US Access Board, Revised 508 Standards (36 CFR part 1194; WCAG 2.0 A and AA by reference; final rule 18 January 2017): https://www.access-board.gov/ict/
- eCFR, 28 CFR 35.200 (Title II web rule, WCAG 2.1 AA): https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H/section-35.200
- Kyle Shachmut, "Questions to Gain the Right Insights for Accessible Procurement", AHG 2022 handout (HECVAT 2021 accessibility questions DOCU-12, ITAC-01 to ITAC-09, GENL 11 to 13): https://accessinghigherground.org/wp/wp-content/uploads/2022/04/QuestionsforAccessibleProcurement-HECVAT-AHG-22-Handout-KyleShachmut.pdf
- FTC, "FTC Approves Final Order Requiring accessiBe to Pay $1 Million", 22 April 2025: https://ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million
- Relman Colfax, Bashin v. Conduent settlement (California False Claims Act, final approval 8 November 2023, $2 million in damages and fees): https://www.relmanlaw.com/news-513
- Lainey Feingold, background on the same case: https://www.lflegal.com/2019/07/false-claim
- Internal: lib/service-pricing.ts (documentation and audit tiers), app/services/compliance-documentation/page.tsx, lib/title-ii/data.ts

## Verify before publishing

1. **HECVAT 4 wording.** The question list above is from the 2021 HECVAT accessibility additions (via the 2022 AHG handout). I could not open the EDUCAUSE Review article on HECVAT 4 (https://er.educause.edu/articles/2025/4/accessibility-in-technology-acquisition-with-hecvat-4) or the current HECVAT spreadsheet; both sit behind a bot check. Secondary sources say HECVAT 4 moved accessibility to its own "IT Accessibility" tab and renumbered the questions (one says ITAC-08 now asks about WCAG 2.1 AA). The draft deliberately avoids HECVAT 4 specifics; confirm against the current spreadsheet before adding any.
2. **University "VPAT within the past year" practice.** A search summary said the University of Michigan requires a VPAT created or updated within the past year; the UMich page returned 403, so this is not used in the draft. The FAQ relies only on the 2021 HECVAT question.
3. **Section508.gov names VPAT 2.4 as current** on its how-to page, while ITI publishes 2.5Rev (April 2025). The draft cites ITI for the current version. Recheck itic.org for any newer revision on the publication date.
4. **ITI licence terms.** ITI's page says only that the VPAT is free to everyone; the template states the service mark and the essential-requirements condition. I did not read ITI's general terms of use (https://www.itic.org/terms-of-use/). No Creative Commons or similar licence was found.
5. **No VPAT-specific False Claims Act or FTC case found.** The Bashin case concerns contract representations, and the accessiBe order concerns overlay marketing claims; the draft says so. Do not imply either was about a VPAT.
6. **Title II date context.** The draft only says state and local governments are "working to" WCAG 2.1 AA; dates live on /compliance/title-ii (reviewed 27 November 2026). If the NFB v. DOJ case or a new DOJ rule changes the standard, revisit that sentence.
7. **Prices and timelines** in the CTA are copied from lib/service-pricing.ts as of 2 December 2026; recheck if pricing changes before publication.
8. **Internal routes** confirmed to exist under app/: /guides/vpat-accessibility-conformance-report, /compliance/title-ii, /tools/url-accessibility-auditor, /guides/automated-vs-manual-accessibility-testing, /guides/accessibility-overlays, /guides/how-to-audit-website-accessibility, /checklists/wcag-2-2, /services/compliance-documentation, /services/accessibility-audits. The proposed /guides/vpat-request-deadline does not exist yet.
9. **First person.** The draft uses "I" once (case-law search) and "our" for site tools and guides, matching the service pages' first-person voice. Adjust if the guide byline is the team.
