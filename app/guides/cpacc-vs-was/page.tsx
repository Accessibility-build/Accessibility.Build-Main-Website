import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import { coursePrice, FeeTable, IndependenceNote } from "@/components/guides/iaap/exam-parts"
import type { FaqItem } from "@/components/seo/faq-section"
import { CPWA_RENEWAL_CREDITS, IAAP_EXAMS, IAAP_SOURCES, usd } from "@/lib/data/iaap-exams"

// Search demand (Dec 2026 autocomplete): "cpacc vs was", "cpwa certification", "cpwa cost".

const { CPACC, WAS } = IAAP_EXAMS
const both = CPACC.fee.standard + WAS.fee.standard
const bothMember = CPACC.fee.member + WAS.fee.member
const route = "/guides/cpacc-vs-was"
const title = "CPACC vs WAS: Which IAAP Certification to Take First"
const description = `CPACC tests broad knowledge and WAS tests technical web skill. Compare cost, experience, format and topics, see which to take first, and how both become the CPWA.`
const datePublished = "2026-12-29"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: ["cpacc vs was", "was vs cpacc", "cpwa certification", "cpwa cost", "iaap certification", "which accessibility certification", "accessibility certification comparison"],
})

const faqs: FaqItem[] = [
  { question: "Is the WAS harder than the CPACC?", answer: "They are hard in different ways, and IAAP does not publish pass rates to compare. The CPACC covers more ground, with nothing technical. The WAS goes deeper, asks you to apply WCAG and ARIA, and requires three to five years of hands-on work before you can sit it." },
  { question: "What is the CPWA and how do I get it?", answer: "Certified Professional in Web Accessibility is what IAAP awards to people who hold both CPACC and WAS. There is no third exam. You have to pass the second exam while the first certification is still valid." },
  { question: "How much does the CPWA cost?", answer: `The price of the two exams: ${usd(both)} at the standard rate, or ${usd(bothMember)} for IAAP members, if you pass both at the first attempt. IAAP lists no separate exam or exam fee for the CPWA.` },
  { question: "Can I take CPACC and WAS in the same session?", answer: "The exam dates are the same for both. Each needs its own application and fee. We would not advise it unless you already know both syllabuses well, because the study hours add up." },
  { question: "Are there other IAAP certifications?", answer: "Yes. IAAP also offers the ADS, Accessible Document Specialist, for people who make documents accessible." },
]

const sections = [
  { id: "short-answer", title: "The short answer" },
  { id: "compare", title: "Side by side" },
  { id: "choose", title: "Which one fits your job" },
  { id: "order", title: "Which to take first" },
  { id: "cpwa", title: "Both together: the CPWA" },
  { id: "cost", title: "Cost of each and of both" },
  { id: "try", title: "Try both for free" },
]

const row = (label: string, a: string, b: string) => <tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>

export default function CpaccVsWasPage() {
  return (
    <GuideShell
      route={route}
      crumb="CPACC vs WAS"
      badge="Certification"
      title={title}
      h1="CPACC or WAS: which to take first"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="iaap cpacc was cpwa certification comparison exam accessibility career"
      glance={{
        groups: [
          { kind: "done", title: "CPACC", items: ["Broad knowledge, no code", "One year of experience, or a new role", `${CPACC.questions} questions, ${usd(CPACC.fee.standard)}`] },
          { kind: "done", title: "WAS", items: ["Building, testing and fixing websites", "Three to five years of hands-on work", `${WAS.questions} questions, ${usd(WAS.fee.standard)}`] },
        ],
      }}
      nextStep={false}
      intro={
        <p>
          IAAP offers two certifications that people often weigh against each other. One is about understanding accessibility, the other about doing it on the web. Here is how they differ, which one matches your work, and what you get for holding both.
        </p>
      }
    >
      <h2 id="short-answer">The short answer</h2>
      <p>
        Take the <strong>CPACC</strong> if you are new to accessibility, or if you manage, design, write, teach or buy. Take the <strong>WAS</strong> if you have spent at least three years building, testing and fixing accessible websites. If you qualify for both and want the CPWA, start with the one closest to your daily work.
      </p>

      <h2 id="compare">Side by side</h2>
      <GuideTable caption={`CPACC and WAS compared, checked ${CPACC.checkedText}`}>
        <thead><tr><th scope="col">Compare</th><th scope="col">CPACC</th><th scope="col">WAS</th></tr></thead>
        <tbody>
          {row("Full name", CPACC.name, WAS.name)}
          {row("Tests", "Knowledge of disability, design and law", "Technical skill in web accessibility")}
          {row("Experience", CPACC.experience, WAS.experience)}
          {row("Questions", `${CPACC.questions} in 2 hours, about 72 seconds each`, `${WAS.questions} in 2 hours, about 96 seconds each`)}
          {row("Technical content", "None", "WCAG, ARIA, HTML and scripting, at the level of concepts")}
          {row("Domain weights", "40%, 40%, 20%", "40%, 40%, 20%")}
          {row("Languages", CPACC.languages, WAS.languages)}
          {row("Standard fee", usd(CPACC.fee.standard), usd(WAS.fee.standard))}
          {row("Pass mark", "600 on a scale of 200 to 800", "600 on a scale of 200 to 800")}
          {row("To keep it", `${CPACC.renewalCredits} education credits in 3 years`, `${WAS.renewalCredits} education credits in 3 years`)}
          {row("Syllabus", `Body of Knowledge, ${CPACC.bodyOfKnowledge}`, `Body of Knowledge, ${WAS.bodyOfKnowledge}`)}
        </tbody>
      </GuideTable>

      <h2 id="choose">Which one fits your job</h2>
      <ul>
        <li><strong>Product or project manager, policy, legal, procurement, HR:</strong> CPACC. The WAS would test work you do not do.</li>
        <li><strong>Designer or content specialist:</strong> CPACC first. Add the WAS only if you also test or code.</li>
        <li><strong>Front-end developer:</strong> WAS, once you have the years. Until then the CPACC gives you the background on disability and law that a code review rarely covers.</li>
        <li><strong>Accessibility tester or auditor:</strong> WAS. It is IAAP&apos;s technical certification for the web.</li>
        <li><strong>Consultant or team lead:</strong> both. You explain the why to managers and the how to developers.</li>
      </ul>

      <h2 id="order">Which to take first</h2>
      <p>
        IAAP sets no order. For most people the CPACC comes first, for a simple reason: you can qualify for it now. The WAS needs years of hands-on work that a course cannot replace.
      </p>
      <p>
        There is one good reason to start with the WAS. If you already test sites for a living, its syllabus is close to what you do, and a pass comes with less new reading. You can then learn the CPACC&apos;s models of disability, universal design principles and conventions as a separate, smaller project.
      </p>
      <p>
        Whichever you choose, watch the three-year limit. The first certification has to be valid when you pass the second, or you do not get the CPWA.
      </p>

      <h2 id="cpwa">Both together: the CPWA</h2>
      <p>
        Hold both and IAAP awards you the <a href={IAAP_SOURCES.cpwa}>Certified Professional in Web Accessibility</a>. There is no extra exam. The CPWA takes the place of the two separate certifications, and one renewal of {CPWA_RENEWAL_CREDITS} education credits every three years replaces the {CPACC.renewalCredits + WAS.renewalCredits} you would need for both.
      </p>

      <h2 id="cost">Cost of each and of both</h2>
      <FeeTable exams={[CPACC, WAS]} />
      <p>
        Both at the standard rate come to {usd(both)}, and to {usd(bothMember)} for members. If you plan to take both, compare that saving of {usd(both - bothMember)} with the cost of membership before you apply for the first. Details, dates and rules are in our guides to the <Link href={CPACC.guide}>CPACC certification</Link> and the <Link href={WAS.guide}>WAS certification</Link>.
      </p>

      <h2 id="try">Try both for free</h2>
      <p>
        The quickest way to feel the difference is to answer some questions. Take the <Link href={CPACC.practiceTest}>free CPACC practice test</Link> and the <Link href={WAS.practiceTest}>free WAS practice test</Link>, 25 questions each. If the WAS questions about code read like your normal week, you have your answer.
      </p>
      <p>
        For full-length practice there are the <Link href="/courses/cpacc-crash-course">CPACC Crash Course</Link> (from {coursePrice(CPACC)}) and the <Link href="/courses/was-crash-course">WAS Crash Course</Link> (from {coursePrice(WAS)}).
      </p>
      <IndependenceNote />
    </GuideShell>
  )
}
