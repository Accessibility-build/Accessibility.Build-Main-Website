import Link from "next/link"
import { GuideShell, guideMetadata } from "@/components/guides/guide-shell"
import { courseFor, coursePrice, DomainTable, FeeTable, IndependenceNote, PractiseBox, SessionTable } from "@/components/guides/iaap/exam-parts"
import type { FaqItem } from "@/components/seo/faq-section"
import { CPWA_RENEWAL_CREDITS, IAAP_EXAMS, IAAP_RENEWAL_FEE, IAAP_SOURCES, usd } from "@/lib/data/iaap-exams"

// Search demand (Dec 2026 autocomplete): "web accessibility specialist certification", "iaap was exam",
// "was exam dates", "was certification cost". Facts: lib/data/iaap-exams.ts.

const exam = IAAP_EXAMS.WAS
const route = exam.guide
const title = "WAS Certification: Web Accessibility Specialist Exam Guide"
const description = `The IAAP Web Accessibility Specialist (WAS) exam: 75 questions, ${usd(exam.fee.standard)} or ${usd(exam.fee.member)} for members, the experience you need, every 2027 exam date and how scoring works.`
const datePublished = "2026-12-29"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: ["was certification", "web accessibility specialist certification", "iaap was exam", "was exam dates 2027", "was certification cost", "web accessibility specialist exam", "iaap was requirements", "cpwa"],
})

const faqs: FaqItem[] = [
  { question: "How much does the WAS exam cost?", answer: `${usd(exam.fee.standard)} at the standard rate, ${usd(exam.fee.member)} for IAAP members and ${usd(exam.fee.emerging)} for candidates from emerging and developing economies, as listed by IAAP on ${exam.checkedText}. Fees are in US dollars and are not refundable.` },
  { question: "Do I have to know how to code to pass the WAS?", answer: "You need to understand HTML, ARIA and scripting well enough to know what they mean for a user. The content outline asks for programming at the level of concepts, not for writing code in the exam. The application, though, asks for years of hands-on work with accessible code." },
  { question: "Which WCAG version does the WAS exam cover?", answer: `The English Body of Knowledge (${exam.bodyOfKnowledge}) covers WCAG 2.2, 2.1 and 2.0. The German and Spanish versions that IAAP publishes are still version 2.1 and cover WCAG 2.0 and 2.1, so candidates in those languages should ask IAAP which version applies.` },
  { question: "Do I need the CPACC before the WAS?", answer: "No. You can take them in either order. If you pass the second one while the first is still valid, IAAP awards you the CPWA." },
  { question: "What is the passing score for the WAS?", answer: "600 on a scale from 200 to 800. IAAP does not publish how many of the 75 questions that takes." },
  { question: "How long is the WAS valid?", answer: `Three years, with ${exam.renewalCredits} education credits to earn in that time. Renewal is free for IAAP members with no gap in membership and ${usd(IAAP_RENEWAL_FEE.standard)} for others.` },
]

const sections = [
  { id: "what", title: "What the WAS proves" },
  { id: "requirements", title: "The experience you need" },
  { id: "cost", title: "What it costs" },
  { id: "dates", title: "2027 exam dates" },
  { id: "format", title: "Format and topics" },
  { id: "questions", title: "What the questions ask of you" },
  { id: "taking", title: "Applying and exam day" },
  { id: "results", title: "Results and retakes" },
  { id: "worth-it", title: "Is it worth it?" },
  { id: "prepare", title: "How to prepare" },
]

export default function WasCertificationPage() {
  return (
    <GuideShell
      route={route}
      crumb="WAS certification"
      badge="Certification"
      title={title}
      h1="WAS certification, explained"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="iaap was web accessibility specialist certification exam study guide practice test wcag aria audit"
      glance={{
        groups: [
          { kind: "done", title: "The exam", items: [`${exam.questions} multiple-choice questions in 2 hours`, `${usd(exam.fee.standard)}, or ${usd(exam.fee.member)} for IAAP members`, "Six sessions a year, online or at a test center", "Pass mark: 600 on a scale of 200 to 800"] },
          { kind: "todo", title: "Your part", items: ["Show 3 to 5 years of hands-on web accessibility work", "Practice with real pages, not only with notes"] },
        ],
      }}
      nextStep={false}
      intro={
        <p>
          The Web Accessibility Specialist (WAS) is the technical web certification of the International Association of Accessibility Professionals (IAAP). This page covers what it asks of you, the experience rule that stops many applications, current fees, all 2027 dates and how it is scored. Checked against IAAP&apos;s pages on {exam.checkedText}.
        </p>
      }
    >
      <h2 id="what">What the WAS proves</h2>
      <p>
        The WAS is for people who build, test and fix websites. IAAP describes the holder as someone with intermediate technical skills across three jobs: developing accessible code, testing it, and auditing a site for a client. It also says plainly that the WAS is not a knowledge test, so reading alone is a weak plan.
      </p>
      <p>If your work is mostly policy, content, design or project management, the CPACC fits better. See <Link href="/guides/cpacc-vs-was">CPACC or WAS: which to take first</Link>.</p>

      <h2 id="requirements">The experience you need</h2>
      <p>
        IAAP asks for three to five years of your own work writing, testing and fixing accessible code in a live setting with real customers. This is where the WAS differs most from the CPACC, and it is checked when you apply.
      </p>
      <ul>
        <li><strong>What counts:</strong> tasks you did yourself, on sites that people use, in all three areas.</li>
        <li><strong>What does not:</strong> courses, teaching, coaching and training projects.</li>
      </ul>
      <p>
        Before you pay for anything, list your tasks beside the job tasks in the <a href={exam.bodyOfKnowledgeUrl}>Body of Knowledge (PDF)</a>. If one of the three areas is thin, spend a few months on it at work first. An application that is turned down can be appealed with new information.
      </p>

      <h2 id="cost">What the WAS exam costs</h2>
      <FeeTable exams={[exam]} />
      <p>
        The fee is not refundable. The lower retake fee can be used once, within a year of your first attempt. Moving to another session costs $50 if you ask at least four business days before your appointment and $100 later than that.
      </p>

      <h2 id="dates">WAS exam dates in 2027</h2>
      <SessionTable />
      <p>
        IAAP publishes one list of <a href={IAAP_SOURCES.dates}>exam sessions</a> for all its exams. Applications close at 5 pm US Eastern Time on the last date shown. The WAS application asks for more detail than the CPACC one, so prepare your work history before the application period opens.
      </p>

      <h2 id="format">Format and topics</h2>
      <DomainTable exam={exam} />
      <p>
        Each question has four choices, and 75 questions in 2 hours gives you about 96 seconds each. That is more time per question than in the CPACC. The exam is closed book and offered in {exam.languages}. The <Link href={exam.studyGuide}>WAS study guide</Link> covers each domain in turn.
      </p>

      <h2 id="questions">What the questions ask of you</h2>
      <p>
        IAAP publishes only <a href={exam.sampleQuestions}>{exam.sampleCount} sample questions</a>, but they show two kinds. Some test facts, such as which ARIA attribute is a property. Others describe how a page behaves and ask which success criterion, if any, it fails. Know the criteria by number, name and level, and practice using them. You should be able to:
      </p>
      <ul>
        <li>say what a screen reader user gets from a given piece of HTML or ARIA;</li>
        <li>tell a WCAG failure from a poor design that still passes;</li>
        <li>say which test would find a problem, and which tools cannot;</li>
        <li>choose what to fix first, and recommend the repair that does the most with the least risk.</li>
      </ul>
      <p>The free <Link href={exam.practiceTest}>WAS practice test</Link> leans towards the second kind, and six of its 25 questions show code, because that is a good way to learn. They are our own, and none comes from an IAAP exam.</p>

      <h2 id="taking">Applying and exam day</h2>
      <p>
        You apply in IAAP&apos;s Certification Portal, wait three to five business days for a decision, pay, and then book your slot with Pearson. You can sit the exam at home with a live proctor on camera, at one of more than 700 Pearson test centers, or at a hosted event.
      </p>
      <p>
        Ask for extra time or other accommodations in the application. If you use a screen reader or magnification, find out from IAAP and Pearson exactly how it works with the exam software in the setting you choose, and test it before the day. At a test center the clock keeps running during a break. Online, breaks have to be approved in advance.
      </p>

      <h2 id="results">Results and retakes</h2>
      <p>
        Results come out four to six weeks after the session closes. You get pass or fail and a note for each domain: above, near or below the standard. There is no percentage. If you do not pass, you wait two sessions before you apply again. IAAP&apos;s handbook allows two retakes within a year, while its WAS FAQ says three attempts, so ask before you count on the third.
      </p>

      <h2 id="worth-it">Is the WAS worth it?</h2>
      <p>
        It helps most when clients or employers use it as a filter: consultancies, agencies that bid for public contracts, and in-house teams that need a recognized auditor. It also makes you cover the parts of the work you normally leave to others: a developer has to learn how an audit is planned, and an auditor has to learn what a script does to focus.
      </p>
      <p>
        It will not replace a portfolio. Two or three audit reports you can show, with names removed, tell an employer more about your judgment than a badge does. Our <Link href="/research/accessibility-salary">accessibility salary study</Link> has figures on pay by experience.
      </p>
      <p>
        Hold both CPACC and WAS, and IAAP gives you the CPWA, Certified Professional in Web Accessibility, with no further exam. It replaces the two and asks for {CPWA_RENEWAL_CREDITS} education credits every three years. IAAP explains it on its <a href={IAAP_SOURCES.cpwa}>CPWA page</a>.
      </p>

      <h2 id="prepare">How to prepare</h2>
      <p>
        IAAP suggests 5 to 10 hours a week for 6 to 8 weeks. Spend at least half of that on real pages: test with a keyboard and a screen reader, read the code behind each problem, and write down the fix. IAAP&apos;s <a href={exam.contentOutline}>content outline</a> and its <a href={exam.sampleQuestions}>{exam.sampleCount} sample questions</a> are free.
      </p>
      <PractiseBox exam={exam} />
      <p>The {courseFor(exam).name} (from {coursePrice(exam)}) adds hands-on labs and questions with code. It does not replace the experience IAAP asks for, and no course can promise a pass.</p>
      <IndependenceNote exam={exam} />
    </GuideShell>
  )
}
