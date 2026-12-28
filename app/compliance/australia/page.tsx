import Link from "next/link"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { PageByline } from "@/components/seo/page-byline"
import { KeyFacts } from "@/components/research/key-facts"
import { NextStep } from "@/components/next-step"
import { SourcesList } from "@/components/compliance/sources-list"
import { WcagVersionByLaw } from "@/components/compliance/wcag-version-by-law"
import { createMetadata } from "@/lib/metadata"
import { lawSource, type PageSource } from "@/lib/data/sources"
import { EN_301_549_V4_CITATION } from "@/lib/data/en-301-549-citation"
import { formatServicePrice, servicePricing } from "@/lib/service-pricing"

const pageTitle = "Australia Web Accessibility Law: DDA 1992 and AHRC Guidance"
// 152 characters, so the meta tag is not clamped mid-sentence.
const pageDescription =
  "Australian web accessibility law: DDA 1992 section 24, AHRC 2025 guidelines (WCAG 2.2 AA, not binding), complaints, government rules and the DDA review."
const ogTitle = encodeURIComponent(pageTitle)

// Dates the page is pinned to. Restamp when the Attorney-General's Department
// publishes an outcome of the review of the Act, when the ACMA makes the
// Telecommunications (Consumer Protections) Industry Standard, when Standards
// Australia adopts a newer EN 301 549, or when the Commission revises its
// Guidelines.
const REVIEWED_ON = "28 December 2026"
const REVIEWED_ISO = "2026-12-28"

export const metadata = createMetadata({
  title: pageTitle,
  description: pageDescription,
  path: "/compliance/australia",
  type: "article",
  image: `/api/og?title=${ogTitle}&section=Compliance`,
  keywords: [
    "australia web accessibility law",
    "disability discrimination act website",
    "dda section 24 website",
    "ahrc guidelines equal access digital goods and services",
    "wcag australia law",
    "wcag 2.2 australia",
    "digital experience policy accessibility",
    "digital inclusion standard",
    "as en 301 549",
    "unjustifiable hardship website",
    "maguire v socog",
    "review of the disability discrimination act",
  ],
})

const linkClass = "text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"

// The Act's address comes from the laws tracker, so it is not retyped here. It
// opens the latest compilation; DDA_COMPILATION pins the one this page was read from.
const DDA = lawSource("australia-dda").href
const DDA_COMPILATION = "https://www.legislation.gov.au/C2004A04426/2026-10-08/text"
const AHRC_ACT = "https://www.legislation.gov.au/C2004A03366/2026-09-18/text"
const TRANSPORT_STANDARDS = "https://www.legislation.gov.au/F2005B01059/2026-10-13/text"
const EDUCATION_STANDARDS = "https://www.legislation.gov.au/F2005L00767/latest/text"
const OUTAGES_STANDARD = "https://www.legislation.gov.au/F2024L01447/latest/text"
const COVERAGE_MAPS_STANDARD = "https://www.legislation.gov.au/F2026L00381/latest/text"
const DIGITAL_ID_RULES = "https://www.legislation.gov.au/F2024L01438/latest/text"
const ASIC_INSTRUMENT = "https://www.legislation.gov.au/F2021L01042/latest/text"
const SPF_TELCO_CODE = "https://www.legislation.gov.au/F2026L01777/latest/text"
const CPR_REGISTERED = "https://www.legislation.gov.au/F2025L01263/asmade/text"
const FRL_SEARCH =
  "https://www.legislation.gov.au/search/text(%22web%20content%20accessibility%20guidelines%22,nameandtext,contains)/status(inforce)/pointintime(latest)"
const GUIDELINES =
  "https://humanrights.gov.au/resource-hub/by-resource-type/guidelines-and-standards/guides-and-standards-disability-rights/guidelines-equal-access-digital-goods-and-services"
const GUIDELINES_CH1 =
  "https://humanrights.gov.au/resource-hub/by-resource-type/pages-missing-assets/chapter-1-legal-and-human-rights-obligations"
const GUIDELINES_CH3 =
  "https://humanrights.gov.au/resource-hub/by-resource-type/guidelines-and-standards/guides-and-standards-disability-rights/chapter-3-standards-and-guidelines-digital-accessibility"
const GUIDELINES_RELEASE =
  "https://humanrights.gov.au/about-us/media-centre/media-releases/disability-rights/new-guidelines-help-providers-digital-tech-meet-accessibility-obligations"
const AHRC_COMPLAINTS = "https://humanrights.gov.au/complaints/complaint-areas/disability-discrimination"
const AHRC_CONCILIATION = "https://humanrights.gov.au/complaints/conciliation-how-it-works"
const AHRC_COMPLAINT_STATS =
  "https://humanrights.gov.au/sites/default/files/document/publication/ar_2023-24_complaint_stats_tables_1.docx"
const AHRC_REVIEW_PAGE =
  "https://humanrights.gov.au/resource-hub/by-resource-type/reviews-and-inquiries/reviews/disability-discrimination-act-review"
const REGISTER = "https://humanrights.gov.au/complaints/conciliation-register-search/conciliation-register-entries"
const REGISTER_271 = `${REGISTER}/resolved-complaint-271-about-disability-discrimination-in-goods,-services-and-facilities`
const REGISTER_109 = `${REGISTER}/18490`
const REGISTER_5 = `${REGISTER}/case-summary-5`
const REGISTER_7 = `${REGISTER}/17421`
const AGD_REVIEW =
  "https://www.ag.gov.au/rights-and-protections/human-rights-and-anti-discrimination/australias-anti-discrimination-law/review-disability-discrimination-act"
const AGD_HUB = "https://consultations.ag.gov.au/rights-and-protections/dda-issues-paper/"
const AGD_ISSUES_PAPER =
  "https://consultations.ag.gov.au/rights-and-protections/dda-community-survey/user_uploads/dda-issues-paper-text.docx"
const DX_POLICY = "https://www.digital.gov.au/policy/digital-experience"
const DSS_CRITERION_3 = "https://www.digital.gov.au/policy/digital-experience/digital-service-standard/criterion-3"
const DIS_CRITERION_4 =
  "https://www.digital.gov.au/policy/digital-experience/digital-inclusion-standard/dis-criterion-4-make-it-accessible"
const STYLE_MANUAL =
  "https://www.stylemanual.gov.au/accessible-and-inclusive-content/agency-responsibilities-and-commitments"
const STANDARDS_AUSTRALIA = "https://store.standards.org.au/product/as-en-301-549-2024"
const ETSI_V321 = "https://www.etsi.org/deliver/etsi_en/301500_301599/301549/03.02.01_60/en_301549v030201p.pdf"
const CPR =
  "https://www.finance.gov.au/procurement-and-grants/procurement/procurement-policy/commonwealth-procurement-rules/accountability-and-transparency"
const CONSIDER_FIRST = "https://architecture.digital.gov.au/consider-first-principle-51-accessibility"
const NSW_POLICY =
  "https://www.nsw.gov.au/nsw-government/digital-nsw/accessibility-and-inclusivity-toolkit/your-responsibilities"
const VIC_POLICY = "https://www.vic.gov.au/make-content-accessible"
const QLD_POLICY =
  "https://www.forgov.qld.gov.au/service-design-and-delivery/design-public-services/digital-accessibility/digital-accessibility-in-queensland"
const WA_POLICY = "https://www.wa.gov.au/government/publications/accessibility-and-inclusivity-standard"
const SA_POLICY = "https://www.accessibility.sa.gov.au/policy/south-australian-government/online-accessibility-policy"
const ABA_PRINCIPLES = "https://www.ausbanking.org.au/wp-content/uploads/2024/01/WEB-10837-AIP-for-Banking-Services.pdf"
const TCP_CODE = "https://www.austelco.org.au/publication/c628/"
const ACMA_CONSULTATION =
  "https://www.acma.gov.au/consultations/2026-09/proposal-make-telecommunications-consumer-protections-industry-standard"
const ACMA_DRAFT = "https://www.acma.gov.au/sites/default/files/2026-09/Consultation-draft-Standard.pdf"
const ACMA_REGISTER = "https://www.acma.gov.au/register-telco-industry-codes-and-standards"

// Entry audit package, so the price in the closing link follows the pricing file.
const auditEntry = servicePricing.audits.tiers[0]

const sources: PageSource[] = [
  {
    label:
      "Disability Discrimination Act 1992 (Cth), Act No. 135 of 1992, Compilation No. 41, compilation date 8 October 2026, Federal Register of Legislation",
    href: DDA_COMPILATION,
    note: "Sections 3, 4, 5, 6, 11, 12, 13, 14, 24, 29A, 31, 32, 41, 42, 44, 59 to 64, 67, 122 and 123, and endnote 3 for assent and commencement",
  },
  {
    label:
      "Australian Human Rights Commission Act 1986 (Cth), Compilation No. 58, compilation date 18 September 2026, Federal Register of Legislation",
    href: AHRC_ACT,
    note: "Sections 3, 11, 46P, 46PF, 46PH, 46PK, 46PO and 46PSA",
  },
  {
    label:
      "Disability Standards for Accessible Public Transport 2002, Compilation No. 5, compilation date 13 October 2026, Federal Register of Legislation",
    href: TRANSPORT_STANDARDS,
    note: "Sections 1.20, 25.2, 27.7, 27.10 and 35.23, the definition of WCAG, and endnote 3 for the 2026 amendment",
  },
  {
    label: "Disability Standards for Education 2005, Compilation No. 1, compilation date 1 August 2026, Federal Register of Legislation",
    href: EDUCATION_STANDARDS,
    note: "Read in full for any mention of WCAG, websites or online delivery; section 6.3",
  },
  {
    label:
      "Telecommunications (Customer Communications for Outages) Industry Standard 2024, Compilation No. 2, compilation date 31 March 2026",
    href: OUTAGES_STANDARD,
    note: "Sections 5, 20, 22 and 25",
  },
  {
    label: "Telecommunications (Mobile Network Coverage Maps) Industry Standard 2026, registered 31 March 2026",
    href: COVERAGE_MAPS_STANDARD,
    note: "Sections 4, 5, 8 and 12",
  },
  {
    label: "Digital ID (Accreditation) Rules 2024, Compilation No. 1, compilation date 19 November 2025",
    href: DIGITAL_ID_RULES,
    note: "Rule 4.49 and the definition of WCAG",
  },
  {
    label: "ASIC (Information under the Deferred Sales Model for Add-On Insurance) Instrument 2021/632",
    href: ASIC_INSTRUMENT,
    note: "Sections 4 and 5",
  },
  {
    label:
      "Scams Prevention Framework SPF Codes amendment instrument for the telecommunications sector code (Federal Register of Legislation F2026L01777), registered 21 December 2026",
    href: SPF_TELCO_CODE,
    note: "Section 2 for commencement and section 4-12",
  },
  {
    label:
      "Federal Register of Legislation, search of titles in force for the phrase Web Content Accessibility Guidelines",
    href: FRL_SEARCH,
    note: "Nine results on 28 December 2026, none of them an Act; a search for WCAG returned the same nine",
  },
  {
    label:
      "Australian Human Rights Commission, Guidelines on equal access to digital goods and services, April 2025: summary, status and glossary",
    href: GUIDELINES,
  },
  {
    label: "Guidelines on equal access to digital goods and services, Chapter 1: Legal and human rights obligations",
    href: GUIDELINES_CH1,
  },
  {
    label: "Guidelines on equal access to digital goods and services, Chapter 3: Standards and Guidelines on digital accessibility",
    href: GUIDELINES_CH3,
  },
  {
    label:
      "Australian Human Rights Commission, New guidelines to help providers of digital tech meet accessibility obligations, media release, April 2025",
    href: GUIDELINES_RELEASE,
  },
  { label: "Australian Human Rights Commission, Disability discrimination complaints", href: AHRC_COMPLAINTS },
  { label: "Australian Human Rights Commission, Conciliation: how it works", href: AHRC_CONCILIATION },
  {
    label: "Australian Human Rights Commission conciliation register, resolved complaint 271 (2025), professional association website",
    href: REGISTER_271,
  },
  {
    label: "Conciliation register, resolved complaint 109 (2024), insurer website",
    href: REGISTER_109,
  },
  {
    label: "Conciliation register, resolved complaint 5 (2021), government agency online sign-in",
    href: REGISTER_5,
  },
  {
    label: "Conciliation register, resolved complaint 7 (2021), university course materials",
    href: REGISTER_7,
  },
  {
    label: "Australian Human Rights Commission, 2023-24 Complaint Statistics (Word file)",
    href: AHRC_COMPLAINT_STATS,
    note: "Table 15, Disability Discrimination Act: complaints received by area",
  },
  {
    label:
      "Australian Human Rights Commission, Disability Discrimination Act review, with the Commission's submission of 14 November 2025",
    href: AHRC_REVIEW_PAGE,
  },
  {
    label: "Attorney-General's Department, Review of the Disability Discrimination Act",
    href: AGD_REVIEW,
  },
  {
    label:
      "Attorney-General's Department consultation hub, Disability Discrimination Act Review: Issues Paper, feedback updated 26 October 2026",
    href: AGD_HUB,
  },
  {
    label: "Attorney-General's Department, Issues Paper: Disability Discrimination Act 1992 Review, text version (Word file)",
    href: AGD_ISSUES_PAPER,
  },
  { label: "Digital Transformation Agency, Digital Experience Policy", href: DX_POLICY },
  { label: "Digital Service Standard, Criterion 3: Leave no one behind", href: DSS_CRITERION_3 },
  { label: "Digital Inclusion Standard, Criterion 4: Make it accessible", href: DIS_CRITERION_4 },
  {
    label: "Australian Government Style Manual, Agency responsibilities and commitments, updated 15 December 2023",
    href: STYLE_MANUAL,
  },
  {
    label: "Standards Australia, AS EN 301 549:2024 Accessibility requirements for ICT products and services, published 1 November 2024",
    href: STANDARDS_AUSTRALIA,
    note: "Store listing and description; the standard itself is sold, and we did not read its text",
  },
  {
    label: "ETSI, CEN and CENELEC, EN 301 549 V3.2.1 (2021-03), Accessibility requirements for ICT products and services (PDF)",
    href: ETSI_V321,
    note: "Title page for the date; the scope clause for its statement about WCAG 2.1",
  },
  {
    label: "Commonwealth Procurement Rules 17 November 2025, Federal Register of Legislation",
    href: CPR_REGISTERED,
    note: "Foreword for the commencement date",
  },
  {
    label: "Department of Finance, Commonwealth Procurement Rules, Accountability and transparency, paragraphs 7.27 and 7.28",
    href: CPR,
  },
  {
    label: "Digital Transformation Agency, Australian Government Architecture, Consider First Principle 5.1 Accessibility",
    href: CONSIDER_FIRST,
  },
  { label: "NSW Government, Accessibility and Inclusivity Toolkit: Your responsibilities", href: NSW_POLICY },
  { label: "Victorian Government, How to make content accessible, updated 27 August 2025", href: VIC_POLICY },
  { label: "Queensland Government, Digital accessibility in Queensland", href: QLD_POLICY },
  {
    label: "Government of Western Australia, Accessibility and Inclusivity Standard, last updated 6 August 2026",
    href: WA_POLICY,
  },
  { label: "Government of South Australia, Online Accessibility Policy", href: SA_POLICY },
  {
    label: "Australian Banking Association, Accessibility and Inclusion Principles for Banking Services, December 2023 (PDF)",
    href: ABA_PRINCIPLES,
  },
  {
    label:
      "Communications Alliance, Industry Code C628:2019 Telecommunications Consumer Protections Code, incorporating Variation No. 1/2022",
    href: TCP_CODE,
    note: "Chapter 3, General Rules",
  },
  {
    label: "Australian Communications and Media Authority, Register of telco industry codes and standards",
    href: ACMA_REGISTER,
  },
  {
    label:
      "Australian Communications and Media Authority, Proposal to make the Telecommunications (Consumer Protections) Industry Standard, consultation closed 10 November 2026",
    href: ACMA_CONSULTATION,
  },
  {
    label: "Consultation draft, Telecommunications (Consumer Protections) Industry Standard 2026, section 19 (PDF)",
    href: ACMA_DRAFT,
  },
  {
    label: "Maguire v SOCOG: the decisions and how we read them (Accessibility.build case study)",
    href: "/cases/maguire-v-socog",
  },
]

const faqs = [
  {
    question: "Is website accessibility a legal requirement in Australia?",
    answer:
      "In practice yes, although no Act says so in those words and we cite no court ruling on the point. Section 24 of the Disability Discrimination Act 1992 makes it unlawful for a person who provides goods or services, or makes facilities available, to discriminate on the ground of disability by refusing to provide them, in the terms on which they are provided, or in the manner in which they are provided. The Act's definition of services includes banking, insurance, entertainment, transport, telecommunications, professional and government services. In Maguire v SOCOG in 2000 the Human Rights and Equal Opportunity Commission, sitting as a tribunal, held that providing information through a website was a service under section 24, and the Australian Human Rights Commission's 2025 guidelines, which are not legally binding, treat websites, apps, software and digital documents as covered. The Act names no technical standard, and section 24 is enforced through individual complaints. A few legislative instruments do name WCAG for particular sectors, such as public transport.",
  },
  {
    question: "Which WCAG version does Australia require?",
    answer:
      "No Act of the Australian Parliament names a WCAG version, and the Disability Discrimination Act names no standard at all. A few binding instruments do, for particular sectors. The Disability Standards for Accessible Public Transport require WCAG 2.1 Level AA for online information about public transport services, for new or substantially altered digital services from 13 October 2026. Two telecommunications industry standards require outage registers to meet Level AA, and mobile coverage maps Level AA or AAA, of WCAG 2.2 or a later version. The Digital ID accreditation rules require Level A of WCAG 2.1 and reasonable steps towards Level AA. The Australian Human Rights Commission's Guidelines on equal access to digital goods and services, published in April 2025, say organisations should conform with WCAG 2.2 at a minimum of Level AA, and the Commission states that the Guidelines are not legally binding. For Australian Government services, the Digital Service Standard and the Digital Inclusion Standard require compliance with the latest version of WCAG, and the Australian Government Style Manual tells agencies to meet Level AA. The current Australian Standard for ICT accessibility, AS EN 301 549:2024, references WCAG 2.1 according to the Commission. In our reading, WCAG 2.2 Level AA is the working target for web content.",
  },
  {
    question: "Does the Disability Discrimination Act apply to small businesses and to companies outside Australia?",
    answer:
      "Section 24 has no size threshold. It applies to a person who provides goods or services, whether for payment or not, and the Act binds the Commonwealth and each State. A small organisation's resources matter mainly through the unjustifiable hardship defence: section 11 lists the financial circumstances of the person and the estimated cost among the circumstances to weigh, and puts the burden of proof on the person claiming hardship. For indirect discrimination, section 6(3) also asks whether a requirement is reasonable, having regard to the circumstances of the case. On reach, section 12 gives the goods and services provisions effect in relation to discrimination by a foreign corporation or an Australian trading or financial corporation, in trade or commerce between Australia and a place outside Australia, and in relation to discrimination within Australia involving persons, things or matters arising outside Australia. Whether a particular overseas seller is caught depends on its facts, so ask an Australian lawyer.",
  },
  {
    question: "What are the penalties for an inaccessible website in Australia?",
    answer:
      "There is no fine for breaching section 24. Section 41 of the Disability Discrimination Act says that, except as expressly provided by Division 4 of Part 2, nothing in the Act makes it an offence to do an act that is unlawful under Part 2. That Division creates offences for other conduct, such as victimisation (imprisonment for 6 months) and advertisements indicating an intention to do an unlawful act (10 penalty units), and section 24 is not among them. If a complaint is not resolved at the Australian Human Rights Commission and goes to court, section 46PO(4) of the Australian Human Rights Commission Act 1986 lets the Federal Court or the Federal Circuit and Family Court of Australia (Division 2) make such orders as it thinks fit. They include a declaration with a direction not to repeat or continue the conduct, an order to perform any reasonable act to redress loss or damage, and damages by way of compensation. The statute gives no scale or cap for damages. Under section 46PSA a successful applicant's costs must generally be paid by the respondent.",
  },
  {
    question: "How does a disability discrimination complaint about a website work?",
    answer:
      "A written complaint is lodged with the Australian Human Rights Commission, which says it costs nothing. The President inquires into it, attempts to conciliate it, and must use best endeavours to finish within 12 months. The Commission describes itself as not a court: it cannot determine that discrimination has happened. It says the outcomes of conciliation might include an apology, a change to a policy or practice, staff training, reinstatement to a job and payment of compensation. A complaint lodged more than 24 months after the events may be terminated. If a complaint is terminated, the person affected has 60 days from the notice, or any further time the court allows, to apply to the Federal Court or the Federal Circuit and Family Court of Australia (Division 2), and in some cases needs the court's leave.",
  },
  {
    question: "Are the Human Rights Commission's digital accessibility guidelines legally binding?",
    answer:
      "No. The Guidelines on equal access to digital goods and services were issued in April 2025 under section 67(1)(k) of the Disability Discrimination Act, which lets the Commission publish guidelines for the avoidance of disability discrimination, and under section 11(1)(n) of the Australian Human Rights Commission Act. The Commission states that they are not legally binding, and that an organisation may not be protected from a finding of unlawful discrimination because it conformed with or relied on them. It also says that, in its view, the Guidelines will help organisations act consistently with the Act. They update the Commission's World Wide Web Access advisory note, version 4.1 of 2014.",
  },
  {
    question: "Is the Disability Discrimination Act being changed?",
    answer:
      "It is under review. The Attorney-General's Department is reviewing the Act after the Australian Government accepted in principle the 15 Disability Royal Commission recommendations that concern it. Public consultation on an Issues Paper ran from 1 August to 14 November 2025 and drew more than 1,100 submissions and survey responses. The proposals include a positive duty on duty holders to take reasonable and proportionate steps to eliminate disability discrimination, and a standalone duty to make adjustments. The Issues Paper does not mention WCAG or propose a web standard. The Australian Human Rights Commission's submission of 14 November 2025 makes 36 recommendations. As of 28 December 2026 the department had published a summary of what it heard, and its review page listed no report, draft bill or timetable.",
  },
]

const hero = [
  { label: "Standard Named in the Act", value: "None", note: "The DDA names no technical standard" },
  { label: "Commission Recommends", value: "WCAG 2.2 AA", note: "2025 Guidelines; not legally binding" },
  { label: "Enforced By", value: "Complaint", note: "Conciliation at the Commission, then the federal courts" },
  { label: "Review of the Act", value: "No outcome", note: "Consultation closed 14 Nov 2025" },
]

const complaintSteps: [string, string, string][] = [
  [
    "1. Complaint",
    "A written complaint is lodged with the Commission by a person aggrieved, alone or with others, or by a person or trade union on their behalf. It must be reasonably arguable that the conduct is unlawful discrimination. The Commission says lodging one is free.",
    "s 46P",
  ],
  [
    "2. Inquiry and conciliation",
    "The President inquires into the complaint and attempts to conciliate it, using best endeavours to finish within 12 months. A conciliation conference is held in private.",
    "ss 46PF, 46PK",
  ],
  [
    "3. Termination",
    "The President may terminate a complaint on listed grounds, one of which is that it was lodged more than 24 months after the events, and must terminate one that has no reasonable prospect of being settled by conciliation.",
    "s 46PH",
  ],
  [
    "4. Application to court",
    "Within 60 days of the termination notice, or within such further time as the court allows, an application may be made to the Federal Court or the Federal Circuit and Family Court of Australia (Division 2). The court's leave is needed unless the complaint was terminated because conciliation had no reasonable prospect or because it raises an issue of public importance.",
    "s 46PO(1) to (3A)",
  ],
  [
    "5. Orders",
    "If the court is satisfied there has been unlawful discrimination, it may make such orders as it thinks fit, including a declaration with a direction not to repeat or continue the conduct, an order to perform any reasonable act to redress loss or damage, and damages by way of compensation.",
    "s 46PO(4)",
  ],
]

type VersionRow = { instrument: string; href: string; applies: string; names: string; status: string }

const versionRows: VersionRow[] = [
  {
    instrument: "Disability Discrimination Act 1992",
    href: DDA,
    applies: "Anyone who provides goods or services or makes facilities available",
    names: "No standard or version",
    status: "Binding law",
  },
  {
    instrument: "Commission's Guidelines on equal access to digital goods and services (April 2025)",
    href: GUIDELINES_CH3,
    applies: "The same organisations, as guidance on meeting the Act",
    names: "WCAG 2.2 at a minimum of Level AA",
    status: "Not legally binding",
  },
  {
    instrument: "Disability Standards for Accessible Public Transport 2002, section 27.7",
    href: TRANSPORT_STANDARDS,
    applies:
      "Public transport operators and providers: online information about their services, for new or substantially altered digital services from 13 October 2026",
    names: "WCAG 2.1 at Level AA or better",
    status: "Binding: a disability standard made under section 31 of the Act",
  },
  {
    instrument: "Telecommunications (Customer Communications for Outages) Industry Standard 2024, section 25(7)",
    href: OUTAGES_STANDARD,
    applies: "Carriers: the published outage register, which must be operational from 30 June 2026",
    names: "Level AA of WCAG 2.2 or a later version",
    status: "Binding: a legislative instrument made by the communications regulator",
  },
  {
    instrument: "Telecommunications (Mobile Network Coverage Maps) Industry Standard 2026, sections 8(8) and 12(6)",
    href: COVERAGE_MAPS_STANDARD,
    applies:
      "Mobile network operators and mobile virtual network operators: coverage maps and coverage information, first published by 30 June 2026",
    names: "Level AA or Level AAA of WCAG 2.2 or a later version",
    status: "Binding: a legislative instrument made by the communications regulator",
  },
  {
    instrument: "Digital ID (Accreditation) Rules 2024, rule 4.49",
    href: DIGITAL_ID_RULES,
    applies: "Accredited entities: public-facing accredited services and information about them",
    names: "Level A of WCAG 2.1 for information on web pages; reasonable steps to meet Level AA",
    status: "Binding on accredited entities",
  },
  {
    instrument: "ASIC Instrument 2021/632, section 5(2)",
    href: ASIC_INSTRUMENT,
    applies: "Add-on insurance information given to a customer by electronic communication",
    names: "Guideline 1.4 of WCAG 2.0 at Level AA",
    status: "Binding: a legislative instrument",
  },
  {
    instrument: "Digital Service Standard and Digital Inclusion Standard",
    href: DX_POLICY,
    applies: "Australian Government digital services in scope of the Digital Experience Policy",
    names: "The latest version of WCAG; the Style Manual sets Level AA",
    status: "Mandatory government policy",
  },
  {
    instrument: "AS EN 301 549:2024",
    href: STANDARDS_AUSTRALIA,
    applies: "ICT products and services, where a rule or a contract calls the standard up",
    names:
      "An adoption of EN 301 549:2021 by Standards Australia's description; the Commission says the standard references WCAG 2.1",
    status:
      "Australian Standard, not law in itself; the 2020 edition is named in the transport standards and in federal procurement guidance",
  },
  {
    instrument: "Accessibility and Inclusion Principles for Banking Services (December 2023)",
    href: ABA_PRINCIPLES,
    applies: "Member banks of the Australian Banking Association that adopt them",
    names: "WCAG 2.1 at a minimum of Level AA, moving to WCAG 2.2 as soon as practicable",
    status: "Industry guide; says it has no force of law",
  },
  {
    instrument: "Telecommunications Consumer Protections Code C628:2019",
    href: TCP_CODE,
    applies: "Telecommunications suppliers: web content in general",
    names:
      "The most recent WCAG at Level A for web content created since the code began; older content and changes to it need only have regard to WCAG",
    status: "Industry code on the regulator's register; replacement proposed",
  },
]

const dxRows: [string, string, string, string][] = [
  ["Digital Service Standard", "1 July 2024", "1 July 2024", "1 July 2025"],
  ["Digital Inclusion Standard", "1 January 2025", "1 January 2025", "1 January 2026"],
  ["Digital Performance Standard", "1 January 2025", "Not listed", "Not listed"],
  [
    "Digital Access Standard",
    "1 January 2025 for services suitable for myGov; 1 January 2026 for the rest",
    "Not listed",
    "Not listed",
  ],
]

const stateRows: [string, string, string, string][] = [
  [
    "New South Wales",
    "Government websites, web content and apps: the current version of WCAG to Level AA. Digital products and services: AS EN 301 549.",
    "Accessibility and Inclusivity Toolkit",
    NSW_POLICY,
  ],
  [
    "Victoria",
    "All digital content and websites must, at a minimum, meet the current WCAG version at Level AA, which the page gives as WCAG 2.2 as of January 2025.",
    "How to make content accessible",
    VIC_POLICY,
  ],
  [
    "Queensland",
    "Digital products, services and systems must meet the latest version of WCAG at both Level A and Level AA.",
    "Digital accessibility in Queensland",
    QLD_POLICY,
  ],
  [
    "Western Australia",
    "All digital content must adopt the latest WCAG standard to AA level. The standard is a mandatory part of the state's Digital Services Policy Framework.",
    "Accessibility and Inclusivity Standard",
    WA_POLICY,
  ],
  [
    "South Australia",
    "New or significantly upgraded government online applications must conform, at a minimum, to WCAG 2.0 Level AA or WCAG 2.1 Level AA.",
    "Online Accessibility Policy",
    SA_POLICY,
  ],
]

const tableWrap =
  "relative overflow-x-auto mb-6 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
const captionClass = "text-left text-sm font-medium text-slate-900 dark:text-white pb-2"
const thClass = "py-3 pr-4 font-semibold text-slate-900 dark:text-white"
const rowHeadClass = "py-3 pr-4 font-medium text-slate-900 dark:text-white"
const h2Class = "text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 break-words"
const h3Class = "text-xl font-semibold text-slate-900 dark:text-white mb-3"
const pClass = "text-slate-600 dark:text-slate-400 mb-4 leading-relaxed"
const pLastClass = "text-slate-600 dark:text-slate-400 leading-relaxed"
const strongClass = "text-slate-900 dark:text-white"

export default function AustraliaCompliancePage() {
  return (
    <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Compliance", url: "https://accessibility.build/compliance" },
          { name: "Australia", url: "https://accessibility.build/compliance/australia" },
        ]}
      />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <ol className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/compliance" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Compliance
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="font-medium text-slate-900 dark:text-white" aria-current="page">
                Australia
              </span>
            </li>
          </ol>
        </div>
      </nav>

      {/* Hero */}
      <header className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-4xl">
            <p className="text-emerald-200 font-semibold text-sm tracking-wider uppercase mb-4">
              Compliance Guide &bull; Australia
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Web Accessibility Law in Australia:{" "}
              <span className="bg-gradient-to-r from-emerald-300 to-amber-200 bg-clip-text text-transparent">
                the Disability Discrimination Act and the 2025 Guidelines
              </span>
            </h1>
            <PageByline route="/compliance/australia" variant="hero" tone="inverse" className="mt-0 mb-5" />
            <p className="text-lg md:text-xl text-slate-300 mb-6 max-w-2xl">
              No Act of the Australian Parliament names a web accessibility standard. The
              Disability Discrimination Act 1992 makes it unlawful to discriminate in providing
              goods, services and facilities. A tribunal decision in 2000 treated a website as a
              service under it, and the Australian Human Rights Commission&apos;s guidelines apply
              it to websites and apps. Those guidelines recommend WCAG 2.2 at Level AA and say
              plainly that they are not legally binding. A few binding instruments do name WCAG for particular sectors,
              public transport and telecommunications among them, and Australian Government
              services must meet the latest version under the Digital Experience Policy. The Act is
              enforced by complaint, not by audit, and it is under review.
            </p>
            <p className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100 mb-10">
              <strong className="font-semibold text-amber-200">Status: in force, and under review.</strong>
              <span>
                Consultation on the review of the Act closed on 14 November 2025. No outcome
                published as of {REVIEWED_ON}. Last checked{" "}
                <time dateTime={REVIEWED_ISO}>{REVIEWED_ON}</time>.
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mt-2">
            {hero.map((t) => (
              <div key={t.label} className="bg-white/10 backdrop-blur-sm rounded-xl p-5 border border-white/10">
                <p className="text-slate-300 text-sm font-medium mb-1">{t.label}</p>
                <p className="text-2xl md:text-3xl font-bold text-white">{t.value}</p>
                <p className="text-slate-300 text-xs mt-1">{t.note}</p>
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <KeyFacts
          title="Australia digital accessibility, the numbers"
          facts={[
            {
              value: "1 Mar 1993",
              label: "Section 24 of the Disability Discrimination Act 1992, the goods, services and facilities provision, has been in force since this date",
              source: "DDA 1992, endnote 3, Compilation No. 41",
              sourceHref: DDA_COMPILATION,
              asOf: "2026-10-08",
            },
            {
              value: "WCAG 2.2 AA",
              label: "The minimum the Australian Human Rights Commission recommends in its Guidelines on equal access to digital goods and services (April 2025), which are not legally binding",
              source: "AHRC Guidelines, chapter 3",
              sourceHref: GUIDELINES_CH3,
              asOf: REVIEWED_ISO,
            },
            {
              value: "24 months",
              label: "A complaint lodged later than this after the events may be terminated by the Commission's President; an application to court is to be made within 60 days of the termination notice, or any further time the court allows",
              source: "AHRC Act 1986, ss 46PH(1)(b) and 46PO(2)",
              sourceHref: AHRC_ACT,
              asOf: "2026-09-18",
            },
            {
              value: "1 Jan 2026",
              label: "The Digital Inclusion Standard has applied to existing public-facing Australian Government digital services in scope of the policy since this date, and to new ones since 1 January 2025",
              source: "Digital Transformation Agency, Digital Experience Policy",
              sourceHref: DX_POLICY,
              asOf: REVIEWED_ISO,
            },
            {
              value: "33%",
              label: "Goods, services and facilities as a share of the areas named in Disability Discrimination Act complaints in 2023 to 2024: 521 of 1,583. One complaint may name more than one area",
              source: "AHRC, 2023-24 Complaint Statistics, Table 15",
              sourceHref: AHRC_COMPLAINT_STATS,
              asOf: REVIEWED_ISO,
            },
            {
              value: "13 Oct 2026",
              label: "From this date, online information about public transport services must meet WCAG 2.1 Level AA where the digital service is new or substantially refurbished or altered",
              source: "Transport Standards, ss 27.7 and 35.23",
              sourceHref: TRANSPORT_STANDARDS,
              asOf: "2026-10-13",
            },
          ]}
        />

        <div className="max-w-3xl mx-auto space-y-16">
          {/* The Act */}
          <section aria-labelledby="dda-heading">
            <h2 id="dda-heading" className={h2Class}>
              The Disability Discrimination Act 1992: What Reaches Websites and Apps
            </h2>
            <p className={pClass}>
              The Disability Discrimination Act 1992 (Cth), Act No. 135 of 1992, received Royal
              Assent on 5 November 1992. Most of it, section 24 included, commenced on 1 March 1993.
              Its objects in section 3 include eliminating, as far as possible, discrimination on
              the ground of disability in &ldquo;the provision of goods, facilities, services and
              land&rdquo;. The text used here is{" "}
              <a href={DDA_COMPILATION} className={linkClass}>
                Compilation No. 41
              </a>
              , which shows the law as in force on 8 October 2026.
            </p>
            <p className={pClass}>
              The Act says nothing about the accessibility of websites or apps, and it does not
              mention WCAG. These provisions do the work:
            </p>
            <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>
                <strong className={strongClass}>Section 24, goods, services and facilities.</strong>{" "}
                It is unlawful for a person who, &ldquo;whether for payment or not, provides goods
                or services, or makes facilities available&rdquo;, to discriminate on the ground of
                disability by refusing to provide them, in the terms or conditions on which they are
                provided, or in the manner in which they are provided.
              </li>
              <li>
                <strong className={strongClass}>Section 4, what counts as a service.</strong>{" "}
                &ldquo;Services&rdquo; includes services relating to banking, insurance,
                superannuation and finance; entertainment, recreation or refreshment; transport or
                travel; telecommunications; services of the kind provided by any profession or
                trade; and services of the kind provided by a government, a government authority or
                a local government body.
              </li>
              <li>
                <strong className={strongClass}>Section 5, direct discrimination.</strong>{" "}
                Treating a person less favourably, because of the disability, than a person without
                the disability would be treated in circumstances that are not materially different.
                Under section 5(2) it also covers not making reasonable adjustments where that has
                the same effect.
              </li>
              <li>
                <strong className={strongClass}>Section 6, indirect discrimination.</strong>{" "}
                Requiring a person to comply with a requirement or condition that, because of the
                disability, they cannot comply with, or can comply with only if reasonable
                adjustments are made, where the requirement disadvantages people with the
                disability. It is not unlawful if the requirement is reasonable in the
                circumstances, and the person imposing it carries the burden of proving that.
              </li>
              <li>
                <strong className={strongClass}>Section 4, reasonable adjustment.</strong>{" "}
                An adjustment is a reasonable adjustment &ldquo;unless making the adjustment would
                impose an unjustifiable hardship on the person&rdquo;.
              </li>
            </ul>
            <p className={pClass}>
              Whether a website is a service was decided early, though not by a court. In{" "}
              <Link href="/cases/maguire-v-socog" className={linkClass}>
                Maguire v SOCOG
              </Link>{" "}
              in 2000, the Human Rights and Equal Opportunity Commission held that providing
              information to the public through the Sydney Olympics website was a service under
              section 24. The Australian Human Rights Commission&apos;s current guidelines, which
              are not legally binding, read the section as covering{" "}
              <a href={GUIDELINES_CH1} className={linkClass}>
                digital goods and services
              </a>{" "}
              generally, &ldquo;whether paid for or free&rdquo;. We cite no court ruling on the
              point.
            </p>

            <h3 className={h3Class}>Who is covered</h3>
            <p className={pClass}>
              Section 24 has no employee or turnover threshold. It applies to &ldquo;a person&rdquo;
              who provides goods or services, and section 14 says the Act binds the Crown in right
              of the Commonwealth and of each of the States. An organisation&apos;s size and
              resources come into it mainly through the unjustifiable hardship defence below. For
              indirect discrimination, section 6(3) also asks whether a requirement is
              &ldquo;reasonable, having regard to the circumstances of the case&rdquo;.
            </p>
            <p className={pClass}>
              Section 12 sets out how far the provisions reach. Among other things, it gives them
              effect in relation to discrimination by &ldquo;a foreign corporation, or a trading or
              financial corporation formed within the limits of the Commonwealth&rdquo; (section
              12(9)), in the course of banking and insurance (section 12(11)), in trade or commerce
              between Australia and a place outside Australia or among the States (section 12(12)),
              and in relation to discrimination within Australia involving persons, things or
              matters arising outside Australia (section 12(13)). Whether a particular overseas
              business is caught depends on its facts, and is a question for an Australian lawyer.
            </p>
            <p className={pClass}>
              Two further provisions deal with who answers for an unlawful act. Under section 122,
              a person who causes, instructs, induces, aids or permits another to do an unlawful
              act is taken also to have done it. Under section 123, conduct by a
              director, employee or agent within their authority is taken to be the conduct of the
              body corporate, unless it shows that it took reasonable precautions and exercised due
              diligence.
            </p>

            <h3 className={h3Class}>Unjustifiable hardship</h3>
            <p className={pClass}>
              The main defence is section 29A: the Division does not make discrimination unlawful
              &ldquo;if avoiding the discrimination would impose an unjustifiable hardship on the
              discriminator&rdquo;. Section 11 says all relevant circumstances must be taken into
              account, including:
            </p>
            <ul className="space-y-2 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>the nature of the benefit or detriment likely to accrue to, or be suffered by, any person concerned</li>
              <li>the effect of the disability of any person concerned</li>
              <li>the financial circumstances of the person claiming hardship, and the estimated expenditure required</li>
              <li>the availability of financial and other assistance</li>
              <li>any relevant action plan given to the Commission under section 64</li>
            </ul>
            <p className={pClass}>
              The burden of proof lies on the person claiming hardship (section 11(2)). The
              Commission&apos;s guidelines add factors of their own for digital cases: the
              standards on digital accessibility that have been in place since 1999, the
              widespread availability of practical advice, and the growth of mainstream tools and
              devices with accessibility built in. In Maguire the
              defence failed on the evidence; our{" "}
              <Link href="/cases/maguire-v-socog" className={linkClass}>
                case study
              </Link>{" "}
              sets out the figures SOCOG relied on and why they did not hold.
            </p>

            <h3 className={h3Class}>Disability standards: one now names WCAG</h3>
            <p className={pClass}>
              Section 31 lets the Minister make disability standards, and section 32 makes it
              unlawful to contravene one. The Attorney-General&apos;s Department&apos;s{" "}
              <a href={AGD_ISSUES_PAPER} className={linkClass}>
                2025 Issues Paper
              </a>{" "}
              lists three in force, for public transport (2002), education (2005) and access to
              premises (2010). None of them is a standard for websites or digital services in
              general, but one now names a web standard.
            </p>
            <p className={pClass}>
              The{" "}
              <a href={TRANSPORT_STANDARDS} className={linkClass}>
                Disability Standards for Accessible Public Transport 2002
              </a>{" "}
              were amended with effect from 13 October 2026. Section 27.7 now says that information
              about public transport services which an operator or provider gives &ldquo;in an
              online format (such as a website or mobile web system)&rdquo; must at least meet Level
              AA of WCAG, and the Standards define WCAG as version 2.1. Section 35.23 applies that
              to new, or substantially refurbished or altered, digital services provided on or
              after that day. The Standards define an operator as a person or organisation that
              provides a public transport service to the public, and draw no line between public
              and private operators.
            </p>
            <p className={pClass}>
              The same Standards use the Australian ICT standard. Section 25.2 requires fare
              systems to comply with parts of AS EN 301 549 (2020), including section 8 for
              hardware and section 11 for software that members of the public use. It applies to
              new conveyances, premises and infrastructure, and to fare system elements installed
              on or after the commencement day. Section 27.10 says any information and
              communication technology an operator or provider intends for public use must be
              accessible, and applies to procurements made on or after the commencement day.
            </p>
            <p className={pLastClass}>
              The{" "}
              <a href={EDUCATION_STANDARDS} className={linkClass}>
                Disability Standards for Education 2005
              </a>
              , which we read in Compilation No. 1 (1 August 2026), name no web standard. They do
              not mention WCAG and say nothing about the accessibility of websites or online
              delivery. Among the measures they list is making course study materials
              &ldquo;available in a format that is appropriate for the student&rdquo; (section
              6.3). The premises standards deal with buildings.
            </p>
          </section>

          {/* Enforcement */}
          <section aria-labelledby="enforcement-heading">
            <h2 id="enforcement-heading" className={h2Class}>
              How the Act Is Enforced: Complaint, Conciliation, Court
            </h2>
            <p className={pClass}>
              Section 24 is enforced by complaint, and there is no fine for breaching it. The
              Commission{" "}
              <a href={AHRC_REVIEW_PAGE} className={linkClass}>
                puts it this way
              </a>
              : &ldquo;Currently the Disability Discrimination Act is reactive, and remedial action
              can only occur after a complaint has been made.&rdquo; Section 41 says that, except
              as expressly provided by Division 4 of Part 2, nothing in the Act makes it an offence
              to do an act that is unlawful under Part 2. That Division creates offences for other
              conduct, such as victimising a person who complains (imprisonment for 6 months) and
              publishing an advertisement that indicates an intention to do an unlawful act (10
              penalty units). Section 24 is not among them. The route for a person who has met a
              barrier is in Part IIB of the{" "}
              <a href={AHRC_ACT} className={linkClass}>
                Australian Human Rights Commission Act 1986
              </a>
              , read here in Compilation No. 58 (18 September 2026):
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="How a disability discrimination complaint proceeds under the Australian Human Rights Commission Act 1986"
              className={tableWrap}
            >
              <table className="w-full min-w-[560px] text-left text-sm border-collapse">
                <caption className={captionClass}>
                  How a disability discrimination complaint proceeds under the Australian Human
                  Rights Commission Act 1986
                </caption>
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700">
                    <th scope="col" className={thClass}>Step</th>
                    <th scope="col" className={thClass}>What the Act provides</th>
                    <th scope="col" className="py-3 font-semibold text-slate-900 dark:text-white">Provision</th>
                  </tr>
                </thead>
                <tbody className="text-slate-600 dark:text-slate-400">
                  {complaintSteps.map(([step, text, provision]) => (
                    <tr key={step} className="border-b border-slate-200 dark:border-slate-800 align-top">
                      <th scope="row" className={rowHeadClass}>{step}</th>
                      <td className="py-3 pr-4">{text}</td>
                      <td className="py-3 whitespace-nowrap">{provision}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={pClass}>
              The Commission is frank about its role. Its{" "}
              <a href={AHRC_COMPLAINTS} className={linkClass}>
                complaints guide
              </a>{" "}
              says it &ldquo;is not a court and cannot determine that discrimination has
              happened&rdquo;; its job is to get both sides of the story and help them resolve the
              complaint. It{" "}
              <a href={AHRC_CONCILIATION} className={linkClass}>
                lists
              </a>{" "}
              five outcomes that conciliation might include: an apology, a change to a policy or
              practice, staff training, reinstatement to a job and payment of compensation.
            </p>
            <p className={pClass}>
              On money, this page gives no penalty or damages scale for a website complaint,
              because the statutes set none. Section 24 carries no penalty, and section 46PO(4)
              puts no scale or cap on damages. What the Commission Act does say is who pays the lawyers. Under section
              46PSA, where an applicant succeeds on one or more grounds the court must order the
              respondent to pay the applicant&apos;s costs, and an applicant can be ordered to pay
              the other side&apos;s costs only in limited cases, such as proceedings brought
              vexatiously or without reasonable cause.
            </p>
            <p className={pLastClass}>
              Complaints about services are common. In the Commission&apos;s{" "}
              <a href={AHRC_COMPLAINT_STATS} className={linkClass}>
                complaint statistics for 2023 to 2024
              </a>{" "}
              (Table 15), goods, services and facilities was the area most often named in
              complaints under the Act: 521 of the 1,583 areas complained about, or 33%, ahead of
              employment at 29%. One complaint may name more than one area, and the figure covers
              every kind of goods and services, not only digital ones.
            </p>
          </section>

          {/* Guidelines */}
          <section aria-labelledby="guidelines-heading">
            <h2 id="guidelines-heading" className={h2Class}>
              The Commission&apos;s 2025 Guidelines: WCAG 2.2 Level AA, Not Legally Binding
            </h2>
            <p className={pClass}>
              In April 2025 the Australian Human Rights Commission published its{" "}
              <a href={GUIDELINES} className={linkClass}>
                Guidelines on equal access to digital goods and services
              </a>
              , prepared in partnership with Intopia. The document describes itself
              as an update of the Commission&apos;s World Wide Web Access: Disability Discrimination
              Act Advisory Note, version 4.1 of 2014, and it widens the subject from websites to
              apps, software, digital documents and &ldquo;any product with a digital
              interface&rdquo;.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>Legal basis and status.</strong>{" "}
              The Guidelines are issued under section 67(1)(k) of the Disability Discrimination
              Act, which gives the Commission the function of preparing and publishing
              &ldquo;guidelines for the avoidance of discrimination on the ground of
              disability&rdquo;, and under section 11(1)(n) of the Australian Human Rights
              Commission Act. On their force, the Commission&apos;s own words are: &ldquo;The
              Guidelines are not legally binding&rdquo;. It adds that an organisation &ldquo;may not
              be protected from a finding of unlawful discrimination&rdquo; because it conformed
              with or relied on them, and that in its view they will help organisations act
              consistently with the Act.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>The WCAG recommendation.</strong>{" "}
              <a href={GUIDELINES_CH3} className={linkClass}>
                Chapter 3
              </a>{" "}
              says: &ldquo;Organisations should conform with WCAG 2.2 at a minimum Level AA&rdquo;.
              It asks them to consider Level AAA criteria where appropriate. The glossary on the{" "}
              <a href={GUIDELINES} className={linkClass}>
                Guidelines&apos; main page
              </a>{" "}
              says it is important to meet the latest published version of WCAG, and the summary
              there calls the standards the Guidelines discuss &ldquo;the minimum organisations
              should aim for&rdquo;.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>What it covers.</strong>{" "}
              <a href={GUIDELINES_CH1} className={linkClass}>
                Chapter 1
              </a>{" "}
              lists the kinds of digital goods and services the Commission has in mind. They
              include websites, intranets and e-commerce; digital documents and emails; software as
              a service; mobile apps and games; services generated by artificial intelligence;
              CAPTCHAs and two-factor authentication; biometric access; payment terminals, ATMs and
              kiosks; and chatbots.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>What it asks organisations to do.</strong>{" "}
              The good practice list is short and concrete: put accessibility in tender documents;
              build it in during design, development and testing; apply the standards in Chapter 3;
              test with a range of people with disability, including people who rely on assistive
              technology; publish an accessibility statement that explains how standards have been
              met; give people an accessible way to get in touch when something does not work; and
              keep the product accessible as it changes.
            </p>
            <p className={pLastClass}>
              <strong className={strongClass}>What it says about shortcuts.</strong>{" "}
              The Guidelines mention web page plug-in overlays that &ldquo;allegedly improve&rdquo;
              accessibility, say that in 2025 artificial intelligence applications are not
              sophisticated enough to be reliable in most situations, and conclude that algorithms
              and artificial intelligence should not be relied upon to enable equal access or to
              prevent discrimination. Our{" "}
              <Link href="/guides/accessibility-overlays" className={linkClass}>
                accessibility overlays guide
              </Link>{" "}
              covers why.
            </p>
          </section>

          {/* Which WCAG version */}
          <section aria-labelledby="version-heading">
            <h2 id="version-heading" className={h2Class}>
              Which WCAG Version Applies in Australia
            </h2>
            <p className={pClass}>
              It depends on which instrument you are reading. The Act binds every organisation and
              names nothing. Five legislative instruments name a WCAG version for a particular
              sector or document, and where one applies to you, its version and level are what
              bind. The rest is guidance, government policy and industry codes. In our reading, the
              rows together point to WCAG 2.2 Level AA as the working target for web content.
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="What each Australian instrument says about WCAG, who it applies to and whether it binds"
              className={tableWrap}
            >
              <table className="w-full min-w-[720px] text-left text-sm border-collapse">
                <caption className={captionClass}>
                  What each Australian instrument says about WCAG, who it applies to and whether it
                  binds. As of {REVIEWED_ON}.
                </caption>
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700">
                    <th scope="col" className={thClass}>Instrument</th>
                    <th scope="col" className={thClass}>Applies to</th>
                    <th scope="col" className={thClass}>What it names</th>
                    <th scope="col" className="py-3 font-semibold text-slate-900 dark:text-white">Status</th>
                  </tr>
                </thead>
                <tbody className="text-slate-600 dark:text-slate-400">
                  {versionRows.map((row) => (
                    <tr key={row.instrument} className="border-b border-slate-200 dark:border-slate-800 align-top">
                      <th scope="row" className={rowHeadClass}>
                        <a href={row.href} className="underline underline-offset-2 hover:decoration-2">
                          {row.instrument}
                        </a>
                      </th>
                      <td className="py-3 pr-4">{row.applies}</td>
                      <td className="py-3 pr-4">{row.names}</td>
                      <td className="py-3">{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={pClass}>
              We found the instruments with a{" "}
              <a href={FRL_SEARCH} className={linkClass}>
                full-text search of the Federal Register of Legislation
              </a>{" "}
              on {REVIEWED_ON} for &ldquo;Web Content Accessibility Guidelines&rdquo; and
              &ldquo;WCAG&rdquo; among titles in force. It returned no Act and nine legislative
              instruments: the five in the table, a telecommunications code under the Scams
              Prevention Framework registered on 21 December 2026 (see the sector rules below), two
              ministerial directions to the communications regulator, and a heritage management
              plan. State and territory legislation is not on that register, and we did not search
              it.
            </p>
            <p className={pClass}>
              If you also serve customers in other countries, the neighbouring regimes name
              different versions. This table is the same one our other compliance guides use:
            </p>
            <WcagVersionByLaw
              ids={["uk-equality-act", "eu-eaa", "ada-title-ii", "canada-aca"]}
              caption="The WCAG version named by four regimes outside Australia, with the source for each."
            />
          </section>

          {/* Government */}
          <section aria-labelledby="government-heading">
            <h2 id="government-heading" className={h2Class}>
              Australian Government Services: the Digital Experience Policy
            </h2>
            <p className={pClass}>
              Federal agencies answer to the Act like everyone else, and to a policy on top of it.
              The Digital Transformation Agency&apos;s{" "}
              <a href={DX_POLICY} className={linkClass}>
                Digital Experience Policy
              </a>{" "}
              &ldquo;is mandated and came into effect from 1 January 2025&rdquo;. It applies to
              investments that are subject to the government&apos;s Investment Oversight Framework,
              and it covers informational and transactional digital services that are new or
              replacement public-facing services, new staff-facing services, or existing
              public-facing services. It rests on four standards, phased in as follows:
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="Dates on which each Digital Experience Policy standard came into effect, by type of service"
              className={tableWrap}
            >
              <table className="w-full min-w-[640px] text-left text-sm border-collapse">
                <caption className={captionClass}>
                  Dates on which each Digital Experience Policy standard came into effect, by type
                  of service. &ldquo;Not listed&rdquo; means the policy&apos;s timeline gives no
                  date for that combination.
                </caption>
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700">
                    <th scope="col" className={thClass}>Standard</th>
                    <th scope="col" className={thClass}>New public-facing services</th>
                    <th scope="col" className={thClass}>New staff-facing services</th>
                    <th scope="col" className="py-3 font-semibold text-slate-900 dark:text-white">Existing public-facing services</th>
                  </tr>
                </thead>
                <tbody className="text-slate-600 dark:text-slate-400">
                  {dxRows.map(([standard, newPublic, newStaff, existing]) => (
                    <tr key={standard} className="border-b border-slate-200 dark:border-slate-800 align-top">
                      <th scope="row" className={rowHeadClass}>{standard}</th>
                      <td className="py-3 pr-4">{newPublic}</td>
                      <td className="py-3 pr-4">{newStaff}</td>
                      <td className="py-3">{existing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={pClass}>
              Accessibility sits in two places.{" "}
              <a href={DSS_CRITERION_3} className={linkClass}>
                Criterion 3 of the Digital Service Standard
              </a>
              , &ldquo;Leave no one behind&rdquo;, and{" "}
              <a href={DIS_CRITERION_4} className={linkClass}>
                Criterion 4 of the Digital Inclusion Standard
              </a>
              , &ldquo;Make it accessible&rdquo;, both require agencies to comply with the
              Disability Discrimination Act 1992, the &ldquo;latest version of the Web Content
              Accessibility Guidelines (WCAG)&rdquo; and the Australian Government Style Manual.
              Neither criterion page names a conformance level. The{" "}
              <a href={STYLE_MANUAL} className={linkClass}>
                Style Manual
              </a>{" "}
              does: its heading is &ldquo;Meet WCAG level AA, but aim higher&rdquo;, it calls WCAG
              2.2 the current version, and it tells agencies to publish a page explaining how far
              their service complies. In our reading, that makes WCAG 2.2 Level AA the target for a
              federal service today.
            </p>
            <p className={pClass}>
              For existing services, the policy says any reporting requirements will be for
              services with more than 50,000 end-to-end transactions or page visits a year. The
              Digital Transformation Agency owns the policy, assesses compliance and decides exemption requests, and an
              exemption never covers the whole policy. It does not apply to state or territory
              services.
            </p>

            <h3 className={h3Class}>Procurement: AS EN 301 549</h3>
            <p className={pClass}>
              Australia has adopted the European ICT accessibility standard as an Australian
              Standard. The current edition is{" "}
              <a href={STANDARDS_AUSTRALIA} className={linkClass}>
                AS EN 301 549:2024
              </a>
              , published on 1 November 2024. Standards Australia&apos;s listing says it
              &ldquo;identically adopts EN 301 549:2021&rdquo; and shows AS EN 301 549:2020 as
              superseded. Chapter 3 of the Commission&apos;s Guidelines describes the same 2024
              edition as adopting the earlier European edition, V3.1.1, so the two official
              descriptions differ, and we have not read the standard itself, which is sold. On the point that
              matters for web content the sources line up: the Commission says the Australian
              standard references WCAG 2.1, and ETSI&apos;s{" "}
              <a href={ETSI_V321} className={linkClass}>
                edition dated March 2021, V3.2.1
              </a>
              , says it reflects the content of WCAG 2.1. Our{" "}
              <Link href="/compliance/en-301-549" className={linkClass}>
                EN 301 549 guide
              </Link>{" "}
              covers the European standard. ETSI published{" "}
              <Link href="/compliance/en-301-549-v4" className={linkClass}>
                EN 301 549 V4.1.1
              </Link>
              , aligned to WCAG 2.2, on {EN_301_549_V4_CITATION.publishedOn}. As of {REVIEWED_ON}{" "}
              the Standards Australia store still lists the 2024 edition as current.
            </p>
            <p className={pClass}>
              The{" "}
              <a href={CPR_REGISTERED} className={linkClass}>
                Commonwealth Procurement Rules 17 November 2025
              </a>
              , which commenced on the date in their title, do not name the standard. What they
              say, in{" "}
              <a href={CPR} className={linkClass}>
                paragraph 7.27
              </a>
              , is that for procurements at or above the relevant threshold,
              &ldquo;where a standard is determined to be applicable&rdquo;, tender responses must
              demonstrate the capability to meet it and contracts must contain evidence of it.
              Paragraph 7.28 adds reasonable enquiries during the contract, including periodic
              auditing by an independent assessor.
            </p>
            <p className={pLastClass}>
              The link to accessibility is made by guidance. The Digital Transformation
              Agency&apos;s{" "}
              <a href={CONSIDER_FIRST} className={linkClass}>
                Consider First Principle 5.1
              </a>{" "}
              tells agencies that where the Australian Standard for accessibility is applicable to
              what they are buying, tender responses must demonstrate the capability to meet it and
              contracts must contain evidence of it. That page still names the superseded 2020
              edition. The Commission&apos;s{" "}
              <a href={GUIDELINES_CH3} className={linkClass}>
                Guidelines
              </a>{" "}
              say the 2024 edition &ldquo;is applicable to most ICT goods or services being procured
              by government&rdquo;, and recommend that, because it references WCAG 2.1, WCAG 2.2 be
              used where appropriate instead. A supplier answering a federal tender may be asked
              for evidence against it. Our{" "}
              <Link href="/guides/vpat-accessibility-conformance-report" className={linkClass}>
                VPAT and conformance report guide
              </Link>{" "}
              explains the usual format.
            </p>
          </section>

          {/* States */}
          <section aria-labelledby="states-heading">
            <h2 id="states-heading" className={h2Class}>
              States and Territories
            </h2>
            <p className={pClass}>
              The federal Act is not the only one. The Commission&apos;s Guidelines note that
              anti-discrimination laws in every federal, state and territory jurisdiction prohibit
              disability discrimination, and section 13(3) of the federal Act says it is not
              intended to exclude or limit a state or territory law that can operate alongside it.
              A person has to choose a route: under section 13(4), someone who has complained under
              a state or territory law cannot then complain to the Commission about the same
              conduct.
            </p>
            <p className={pClass}>
              Three of those laws already go further than the federal Act in one respect. The
              Attorney-General&apos;s Department&apos;s{" "}
              <a href={AGD_ISSUES_PAPER} className={linkClass}>
                Issues Paper
              </a>{" "}
              records that positive duties
              to eliminate discrimination exist in Victoria&apos;s Equal Opportunity Act 2010
              (section 15), the Northern Territory&apos;s Anti-Discrimination Act 1992 (as of
              January 2024) and the Australian Capital Territory&apos;s Discrimination Act 1991
              (in effect from September 2024). We have not read the state and territory Acts for
              this page and did not search them for a named web standard, so this page says nothing
              about whether any of them has one. Take advice before relying on any of them.
            </p>
            <p className={pClass}>
              What we did confirm, from each government&apos;s own page, is the standard five
              states set for their own digital services:
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="The WCAG standard five state governments set for their own digital services"
              className={tableWrap}
            >
              <table className="w-full min-w-[600px] text-left text-sm border-collapse">
                <caption className={captionClass}>
                  The WCAG standard five state governments set for their own digital services. These
                  policies bind government agencies, not private businesses. Read {REVIEWED_ON}.
                </caption>
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700">
                    <th scope="col" className={thClass}>Government</th>
                    <th scope="col" className={thClass}>What its policy says</th>
                    <th scope="col" className="py-3 font-semibold text-slate-900 dark:text-white">Source</th>
                  </tr>
                </thead>
                <tbody className="text-slate-600 dark:text-slate-400">
                  {stateRows.map(([state, text, label, href]) => (
                    <tr key={state} className="border-b border-slate-200 dark:border-slate-800 align-top">
                      <th scope="row" className={rowHeadClass}>{state}</th>
                      <td className="py-3 pr-4">{text}</td>
                      <td className="py-3">
                        <a href={href} className={linkClass}>
                          {label}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={pLastClass}>
              The Commission&apos;s Guidelines also list accessibility commitments by Tasmania, the
              Australian Capital Territory and the Northern Territory. We did not check those
              against the governments&apos; own pages, so they are not in the table.
            </p>
          </section>

          {/* Sector rules */}
          <section aria-labelledby="sectors-heading">
            <h2 id="sectors-heading" className={h2Class}>
              Sector Rules: Transport, Telecommunications, Banking and More
            </h2>
            <p className={pClass}>
              <strong className={strongClass}>Public transport.</strong>{" "}
              As set out above, the{" "}
              <a href={TRANSPORT_STANDARDS} className={linkClass}>
                transport disability standards
              </a>{" "}
              require WCAG 2.1 Level AA for online information about public transport services,
              for new or substantially altered digital services from 13 October 2026, and
              contravening a disability standard is unlawful under section 32 of the Act.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>Telecommunications.</strong>{" "}
              Two industry standards made by the Australian Communications and Media Authority
              under the Telecommunications Act 1997 name WCAG in duties on carriers and mobile
              operators. Section 25(7) of the{" "}
              <a href={OUTAGES_STANDARD} className={linkClass}>
                Telecommunications (Customer Communications for Outages) Industry Standard 2024
              </a>{" "}
              says the published version of a carrier&apos;s outage register must satisfy the Level
              AA success criteria of WCAG, defined as WCAG 2.2 or guidelines that extend, replace or
              supersede it; the register must be operational at all times on and after 30 June
              2026. Sections 8(8) and 12(6) of the{" "}
              <a href={COVERAGE_MAPS_STANDARD} className={linkClass}>
                Telecommunications (Mobile Network Coverage Maps) Industry Standard 2026
              </a>{" "}
              say mobile network operators and mobile virtual network operators must only publish
              coverage maps and coverage information that satisfy Level AA or Level AAA, with maps
              first published no later than 30 June 2026.
            </p>
            <p className={pClass}>
              A third instrument is newer. An{" "}
              <a href={SPF_TELCO_CODE} className={linkClass}>
                amendment registered on 21 December 2026
              </a>{" "}
              adds a telecommunications code to the Scams Prevention Framework. Its section 4-12
              says the scam information a regulated provider must publish on its website and apps
              has to satisfy Level AA of WCAG 2.2. Its commencement depends on a companion
              instrument, and we have not confirmed when that duty starts.
            </p>
            <p className={pClass}>
              For a telecommunications company&apos;s website as a whole, the rule is older and
              weaker. The{" "}
              <a href={TCP_CODE} className={linkClass}>
                Telecommunications Consumer Protections Code
              </a>{" "}
              (C628:2019, incorporating Variation No. 1/2022) is on the regulator&apos;s{" "}
              <a href={ACMA_REGISTER} className={linkClass}>
                register of industry codes
              </a>
              . It requires a supplier to ensure that web content complies with the most recent
              WCAG Level A success criteria. For web content that existed before the code commenced
              on 1 August 2019, and for later amendments to and enhancements of that content, the
              supplier need only &ldquo;have regard to&rdquo; WCAG. The Authority has{" "}
              <a href={ACMA_CONSULTATION} className={linkClass}>
                proposed replacing the code
              </a>{" "}
              with an industry standard. Section 19 of the{" "}
              <a href={ACMA_DRAFT} className={linkClass}>
                consultation draft
              </a>{" "}
              would require a provider&apos;s digital content to comply with the current WCAG,
              which a note gives as WCAG 2.2, within 12 months of commencement. The draft names no
              conformance level and has no commencement date. Consultation closed on 10 November
              2026, and as of {REVIEWED_ON} the regulator&apos;s page says submissions are under
              review.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>Banking.</strong>{" "}
              The Australian Banking Association&apos;s{" "}
              <a href={ABA_PRINCIPLES} className={linkClass}>
                Accessibility and Inclusion Principles for Banking Services
              </a>{" "}
              (December 2023) ask banks&apos; websites to conform to WCAG 2.1 to a minimum of Level
              AA, with a note that banks should move to WCAG 2.2 as soon as practicable. The
              document is candid about its weight: &ldquo;These Principles do not have the force of
              law&rdquo;, and each member bank decides whether to adopt the practices in it. The
              Association says it will review them every three years.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>Digital identity.</strong>{" "}
              Rule 4.49 of the{" "}
              <a href={DIGITAL_ID_RULES} className={linkClass}>
                Digital ID (Accreditation) Rules 2024
              </a>{" "}
              requires an accredited entity to ensure that public-facing information about its
              accredited services on its web pages satisfies the Level A success criteria of WCAG
              2.1, and to take reasonable steps to ensure that its public-facing accredited services
              and that information satisfy Level AA.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>Add-on insurance.</strong>{" "}
              One instrument names a single guideline.{" "}
              <a href={ASIC_INSTRUMENT} className={linkClass}>
                ASIC Instrument 2021/632
              </a>{" "}
              prescribes the information a customer must be given under the deferred sales model
              for add-on insurance. When it is given by electronic communication, section 5(2) says
              it must be displayed in a format that complies with Guideline 1.4 of WCAG 2.0 at Level
              AA.
            </p>
            <p className={pLastClass}>
              <strong className={strongClass}>Education.</strong>{" "}
              The{" "}
              <a href={EDUCATION_STANDARDS} className={linkClass}>
                Disability Standards for Education 2005
              </a>{" "}
              name no web standard, as noted above. They require education providers to make
              reasonable adjustments, and list accessible teaching materials and appropriately
              formatted study materials among the measures a provider may take (section 6.3). One
              conciliated complaint under them is described below.
            </p>
          </section>

          {/* Cases */}
          <section aria-labelledby="cases-heading">
            <h2 id="cases-heading" className={h2Class}>
              Cases and Complaints: Maguire and After
            </h2>
            <p className={pClass}>
              <strong className={strongClass}>Maguire v SOCOG (2000).</strong>{" "}
              The starting point is still the Sydney Olympics case. The Human Rights and Equal
              Opportunity Commission found that the Games website discriminated against a blind
              user, rejected the organisers&apos; unjustifiable hardship defence, and later declared
              A$20,000 in compensation. It was a decision of the Commission sitting as a tribunal,
              not of a court, and its declarations named three specific fixes. The 2025 Guidelines
              cite it for the applicability of WCAG under the Act; our{" "}
              <Link href="/cases/maguire-v-socog" className={linkClass}>
                case study of Maguire v SOCOG
              </Link>{" "}
              shows what the decision did and did not order.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>The Commonwealth Bank &ldquo;Albert&rdquo; terminal.</strong>{" "}
              The Guidelines&apos;{" "}
              <a href={GUIDELINES_CH1} className={linkClass}>
                first chapter
              </a>{" "}
              records a second matter. Graeme Innes and Nadia Mattiazzo, who are vision impaired,
              complained to the Commission about the accessibility of the bank&apos;s touch-screen
              EFTPOS machine. The complaints did not settle at the Commission, and the matter
              reached a settlement in the Federal Court. According to the Guidelines, the bank
              agreed to upgrade the machine&apos;s software and to give merchants more training and
              support. The Guidelines add that the bank also endorsed the banking association&apos;s
              accessibility principles. It ended in a settlement, not a judgment.
            </p>
            <p className={pClass}>
              <strong className={strongClass}>Conciliated complaints.</strong>{" "}
              Conciliation conferences are private, but the Commission publishes de-identified
              summaries of a selection of resolved complaints, each resolved without admission of
              liability. Three show what digital complaints look like in practice:
            </p>
            <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>
                A blind member complained that her{" "}
                <a href={REGISTER_271} className={linkClass}>
                  professional association&apos;s website
                </a>{" "}
                did not work with screen reading software (2025). The association apologised,
                undertook a project to make the site accessible, agreed to consult her on what to
                fix first, and gave her a contact point in the meantime.
              </li>
              <li>
                A man with a vision impairment could not get a car insurance quote from an{" "}
                <a href={REGISTER_109} className={linkClass}>
                  insurer&apos;s website
                </a>{" "}
                (2024). The insurer changed its website and processes, and he treated that as
                resolving the complaint.
              </li>
              <li>
                A woman with a vision impairment could not sign in to a{" "}
                <a href={REGISTER_5} className={linkClass}>
                  government agency&apos;s online services
                </a>{" "}
                once it required a security code sent by text message (2021). The agency undertook
                to give her face-to-face help.
              </li>
            </ul>
            <p className={pLastClass}>
              A fourth, in education, ended with a{" "}
              <a href={REGISTER_7} className={linkClass}>
                university agreeing to convert course materials
              </a>{" "}
              from PDF to a format that worked with the student&apos;s screen reader (2021). None of
              these summaries records a WCAG level, and none is a precedent. They are the
              Commission&apos;s own account of how such complaints end.
            </p>
          </section>

          {/* Review */}
          <section aria-labelledby="review-heading">
            <h2 id="review-heading" className={h2Class}>
              The Review of the Act: What Could Change
            </h2>
            <p className={pClass}>
              The Attorney-General&apos;s Department is{" "}
              <a href={AGD_REVIEW} className={linkClass}>
                reviewing the Disability Discrimination Act
              </a>
              . The review follows the Disability Royal Commission, which made 222 recommendations.
              On 31 July 2024 the Australian Government published its response, accepting in
              principle the 15 that concern the Act, and it committed $6.9 million to reviewing and
              modernising the Act.
            </p>
            <p className={pClass}>
              Public consultation on an Issues Paper opened on 1 August 2025 and closed on 14
              November 2025. The department reports 29 workshops, seminars and focus groups, more
              than 1,100 people at its sessions, and more than 1,100 submissions and survey
              responses. It has published the submissions it had consent to publish and a{" "}
              <a href={AGD_HUB} className={linkClass}>
                summary of what it heard
              </a>
              , updated on 26 October 2026.
            </p>
            <p className={pClass}>
              The proposals that would matter most to website owners are these:
            </p>
            <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>
                <strong className={strongClass}>A positive duty.</strong>{" "}
                The{" "}
                <a href={AGD_ISSUES_PAPER} className={linkClass}>
                  Issues Paper
                </a>{" "}
                notes that the Act &ldquo;does not currently impose any duties&rdquo; on duty
                holders to take steps to eliminate discrimination proactively. The recommended
                duty would require reasonable and proportionate measures to eliminate disability
                discrimination as far as possible, with the Commission able to act where a duty
                holder is not taking appropriate steps. The department reports support from
                disability organisations and legal experts, and mixed views among duty holders.
              </li>
              <li>
                <strong className={strongClass}>A standalone duty to make adjustments.</strong>{" "}
                Many respondents supported one. Views were mixed on removing the word
                &ldquo;reasonable&rdquo;.
              </li>
              <li>
                <strong className={strongClass}>Unjustifiable hardship.</strong>{" "}
                The recommendation is that two more factors be weighed when deciding whether an
                adjustment would impose unjustifiable hardship: how much the person with disability
                has been consulted, and what alternative options were available to remove or reduce
                the hardship. The Royal Commission also recommended requiring duty holders to
                document the factors they considered and give reasons for claiming hardship.
              </li>
            </ul>
            <p className={pClass}>
              The{" "}
              <a href={AGD_ISSUES_PAPER} className={linkClass}>
                Issues Paper
              </a>{" "}
              does not mention WCAG and does not propose a web accessibility standard. The
              Commission&apos;s{" "}
              <a href={AHRC_REVIEW_PAGE} className={linkClass}>
                submission of 14 November 2025
              </a>{" "}
              makes 36 recommendations. They include the positive duty and civil penalties for
              breaching it, and the body of the submission says there is merit in considering new
              disability standards for other areas, giving digital communication technology as its
              example. These are positions put to a review, not law.
            </p>
            <p className={pLastClass}>
              <strong className={strongClass}>No outcome published as of {REVIEWED_ON}.</strong>{" "}
              On that date the department&apos;s review page listed no report, draft bill or
              timetable. The department says feedback is being used to inform the next stages of
              the review, and that there will be further opportunities to take part. This page
              will be restamped when that changes; our{" "}
              <Link href="/research/accessibility-laws" className={linkClass}>
                accessibility laws tracker
              </Link>{" "}
              follows the other jurisdictions.
            </p>
          </section>

          {/* What to do */}
          <section aria-labelledby="steps-heading">
            <h2 id="steps-heading" className={h2Class}>
              What To Do If You Sell to Australians
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              None of this is legal advice. It is what the sources above point to for an
              organisation with customers in Australia, wherever it is based.
            </p>
            <ol className="space-y-4 text-slate-600 dark:text-slate-400 leading-relaxed list-decimal pl-5">
              <li>
                <strong className={strongClass}>Work to WCAG 2.2 Level AA.</strong>{" "}
                The Act names no standard, but the Commission&apos;s Guidelines do. The federal
                standards ask for the latest version of WCAG, with Level AA supplied by the Style
                Manual, and four of the five state policies above ask for the current version at
                Level AA. Our{" "}
                <Link href="/checklists/wcag-2-2" className={linkClass}>
                  WCAG 2.2 checklist
                </Link>{" "}
                turns it into a task list.
              </li>
              <li>
                <strong className={strongClass}>Check whether a sector instrument names a standard for you.</strong>{" "}
                Public transport operators and providers, telecommunications carriers and mobile
                operators, accredited digital identity entities, and businesses that give customers
                the prescribed add-on insurance information each have a legislative instrument that
                names a WCAG version and level. Read the instrument for your sector: it binds in a
                way the Guidelines do not.
              </li>
              <li>
                <strong className={strongClass}>Test the tasks customers come to do.</strong>{" "}
                Section 24 is about whether a person can get the service, so start with the
                journeys that matter: finding a product, signing in, paying, getting help. The
                Guidelines ask for testing with people with disability, including people who use
                assistive technology. Our guide on{" "}
                <Link href="/guides/how-to-audit-website-accessibility" className={linkClass}>
                  how to audit a website for accessibility
                </Link>{" "}
                sets out a method.
              </li>
              <li>
                <strong className={strongClass}>Fix barriers in the code.</strong>{" "}
                The Guidelines warn against relying on algorithms and artificial intelligence to
                provide equal access. A widget on top of a page leaves the page as it was.
              </li>
              <li>
                <strong className={strongClass}>Publish an accessibility statement and a way to reach you.</strong>{" "}
                Both are on the Commission&apos;s good practice list. In the 2025 complaint above,
                the member said she had raised the problems and the association had not done enough.
                The{" "}
                <Link href="/tools/accessibility-statement-generator" className={linkClass}>
                  accessibility statement generator
                </Link>{" "}
                gives you a draft, and the{" "}
                <Link href="/guides/how-to-write-an-accessibility-statement" className={linkClass}>
                  statement guide
                </Link>{" "}
                explains what to put in it.
              </li>
              <li>
                <strong className={strongClass}>Put accessibility into what you buy.</strong>{" "}
                Ask suppliers for evidence against WCAG 2.2 AA or AS EN 301 549 before you sign,
                and at renewal. If you sell to Australian governments, you may be asked the same.
              </li>
              <li>
                <strong className={strongClass}>Keep a record of what you assessed, fixed and planned.</strong>{" "}
                The burden of proving unjustifiable hardship is on the organisation that claims it,
                and section 11 counts an action plan given to the Commission among the relevant
                circumstances. Sections 59 to 64 let any organisation covered by the Act prepare
                one.
              </li>
              <li>
                <strong className={strongClass}>Answer a complaint quickly and in substance.</strong>{" "}
                The outcomes the Commission says conciliation might include are an apology, a
                change to a policy or practice, staff training, reinstatement to a job and
                compensation. A complaint that is terminated without being resolved can go to a
                federal court within 60 days, or any further time the court allows.
              </li>
              <li>
                <strong className={strongClass}>Watch the review.</strong>{" "}
                A positive duty, if enacted, would shift the emphasis from what the Issues Paper
                calls a &ldquo;reactive, complaints-based model&rdquo; to one where organisations
                assess their own compliance in advance. The{" "}
                <Link href="/compliance/deadlines" className={linkClass}>
                  compliance deadlines calendar
                </Link>{" "}
                tracks dated changes in other jurisdictions.
              </li>
            </ol>

            <NextStep
              source="compliance_australia"
              headingLevel="h3"
              className="mt-10"
              heading="Check one of your own pages"
              body="Paste the address of a live page to see which WCAG failures an automated scan finds on it. Automated checks cover only part of WCAG, so a clean result is a starting point, not evidence that the page meets the Act."
              link={{
                label: `WCAG 2.2 AA audit, from ${formatServicePrice(auditEntry.price)}`,
                href: "/services/accessibility-audits",
                description: `${auditEntry.name}: ${auditEntry.description}`,
              }}
            />
          </section>

          {/* FAQ */}
          <FaqSection faqs={faqs} title="Frequently Asked Questions" as="h2" className="scroll-mt-24" />

          {/* Sources */}
          <SourcesList
            sources={sources}
            intro={`Every date, section number and quotation on this page was read from the documents below on ${REVIEWED_ON}, with two exceptions that come from our own pages: the Maguire v SOCOG facts, from our case study and the Commission's summary in Chapter 1 of its Guidelines, and the publication date of EN 301 549 V4.1.1, from our EN 301 549 guide. Law firm and vendor summaries were used only to find the primary texts.`}
          />

          {/* Disclaimer */}
          <section aria-label="Disclaimer">
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                Educational Content, Not Legal Advice
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                This page is provided for general educational purposes only and does not constitute
                legal advice. The Disability Discrimination Act is under review, the
                Commission&apos;s Guidelines are not legally binding, and statements marked as our
                reading are not official positions. For advice about your specific situation,
                consult a lawyer experienced in Australian discrimination law.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Related Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <RelatedContent
          excludeUrl="/compliance/australia"
          content="Australia accessibility law Disability Discrimination Act WCAG 2.2 AA accessibility statement EN 301 549 procurement audit checklist Maguire SOCOG"
          title="Related Resources"
          maxItems={3}
        />
      </section>
    </div>
  )
}
