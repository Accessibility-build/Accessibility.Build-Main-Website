import Link from "next/link"
import { GuideShell, guideMetadata } from "@/components/guides/guide-shell"
import { courseFor, coursePrice, DomainTable, FeeTable, IndependenceNote, PractiseBox, SessionTable } from "@/components/guides/iaap/exam-parts"
import type { FaqItem } from "@/components/seo/faq-section"
import { IAAP_EXAMS, IAAP_RENEWAL_FEE, IAAP_SOURCES, usd } from "@/lib/data/iaap-exams"

// Search demand (Dec 2026 autocomplete): "cpacc certification cost", "cpacc exam dates 2026",
// "cpacc passing score", "cpacc requirements", "is cpacc worth it". Facts: lib/data/iaap-exams.ts.

const exam = IAAP_EXAMS.CPACC
const route = exam.guide
const title = "CPACC Certification: Cost, 2027 Exam Dates, Requirements"
const description = `The IAAP CPACC exam costs ${usd(exam.fee.standard)}, or ${usd(exam.fee.member)} for members. All six 2027 exam sessions with deadlines, who can apply, the passing score, and how to prepare.`
const datePublished = "2026-12-29"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: ["cpacc certification", "cpacc certification cost", "cpacc exam dates 2027", "cpacc requirements", "cpacc passing score", "cpacc exam", "is cpacc worth it", "iaap certification cost"],
})

const faqs: FaqItem[] = [
  { question: "How much does the CPACC exam cost?", answer: `${usd(exam.fee.standard)} at the standard rate, ${usd(exam.fee.member)} for IAAP members and ${usd(exam.fee.emerging)} for candidates from emerging and developing economies, as listed by IAAP on ${exam.checkedText}. Fees are in US dollars and are not refundable. A first retake within a year costs ${usd(exam.retakeFee.standard)}, ${usd(exam.retakeFee.member)} or ${usd(exam.retakeFee.emerging)}.` },
  { question: "What is the CPACC passing score?", answer: "600 on a scale from 200 to 800. IAAP does not give percentage scores and does not publish how many of the 100 questions you need to answer correctly." },
  { question: "How hard is the CPACC exam?", answer: "IAAP does not publish a pass rate in its handbook or on its exam pages, so be careful with any figure you see quoted. The questions need no code. In our view the breadth is the hard part: disability, design and law in one paper, at about 72 seconds a question." },
  { question: "Can I take the CPACC exam online?", answer: "Yes, with a live proctor who watches through your webcam and microphone. You can also go to a Pearson test center or a hosted event. IAAP does not offer the online option in China, Cuba, Iran, North Korea, Russia, Sudan or Syria." },
  { question: "Do I need experience to take the CPACC?", answer: "You need one year of experience in accessibility, or a new or changing role that gives you some responsibility for it. With less than a year, the application asks about your background and goals." },
  { question: "How long is the CPACC valid?", answer: `Three years. To keep it you earn ${exam.renewalCredits} education credits in that time. Renewal is free for IAAP members with no gap in membership and ${usd(IAAP_RENEWAL_FEE.standard)} for others.` },
]

const sections = [
  { id: "what", title: "What it is and who it is for" },
  { id: "cost", title: "What it costs" },
  { id: "dates", title: "2027 exam dates" },
  { id: "requirements", title: "Requirements" },
  { id: "format", title: "Format and topics" },
  { id: "apply", title: "How to apply" },
  { id: "exam-day", title: "Exam day" },
  { id: "results", title: "Results and passing score" },
  { id: "retake", title: "If you do not pass" },
  { id: "worth-it", title: "Is it worth it?" },
  { id: "prepare", title: "How to prepare" },
]

export default function CpaccCertificationPage() {
  return (
    <GuideShell
      route={route}
      crumb="CPACC certification"
      badge="Certification"
      title={title}
      h1="CPACC certification, explained"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="iaap cpacc certification exam study guide practice test accessibility career salary"
      glance={{
        groups: [
          { kind: "done", title: "The exam", items: [`${exam.questions} multiple-choice questions in 2 hours`, `${usd(exam.fee.standard)}, or ${usd(exam.fee.member)} for IAAP members`, "Six sessions a year, online or at a test center", "Pass mark: 600 on a scale of 200 to 800"] },
          { kind: "todo", title: "Your part", items: ["Apply in the two weeks before a session starts", "Plan 6 to 8 weeks of study"] },
        ],
      }}
      nextStep={false}
      intro={
        <p>
          The CPACC is the entry certification of the International Association of Accessibility Professionals (IAAP). This page gives the current fees, every exam date for 2027, who can apply, how the exam works and an honest view of when it is worth the money. Checked against IAAP&apos;s pages on {exam.checkedText}.
        </p>
      }
    >
      <h2 id="what">What it is and who it is for</h2>
      <p>
        CPACC stands for {exam.name}. It tests broad knowledge: how disabilities affect people, what assistive technologies do, how universal design works, and which laws and standards apply. It does not test code.
      </p>
      <p>
        IAAP describes it as a fit for people who manage and support accessibility and who may not design, build or test the technical parts themselves. In practice that means project and product managers, designers, content and policy staff, trainers, procurement teams, and developers or testers who want the background before a technical exam. If your work is code and audits, read <Link href="/guides/cpacc-vs-was">CPACC or WAS: which to take first</Link>.
      </p>

      <h2 id="cost">What the CPACC exam costs</h2>
      <FeeTable exams={[exam]} />
      <p>The exam fee is not refundable. Other costs that people miss:</p>
      <ul>
        <li><strong>Changing your appointment.</strong> A new date in the same session costs $50 at Pearson. Moving to a later session costs $50 if you ask at least four business days ahead, and $100 after that.</li>
        <li><strong>Membership.</strong> Members pay {usd(exam.fee.standard - exam.fee.member)} less for the exam, and IAAP gives them the Princeton University CPACC preparation course free. Compare that with the price of joining.</li>
        <li><strong>Renewal.</strong> Every three years: free for members with no gap in membership, {usd(IAAP_RENEWAL_FEE.standard)} for others, {usd(IAAP_RENEWAL_FEE.emerging)} in emerging economies.</li>
      </ul>
      <p>The lowest rate depends on your country. IAAP keeps the list of emerging and developing economies it accepts on its <a href={exam.page}>CPACC page</a>.</p>

      <h2 id="dates">CPACC exam dates in 2027</h2>
      <SessionTable />
      <p>
        Applications close at 5 pm US Eastern Time, on the day the session starts. Do not wait until then: IAAP needs several business days to review an application, and appointments cannot be moved in the last three days of a session. The dates come from IAAP&apos;s <a href={IAAP_SOURCES.dates}>exam session page</a>, which has one list for all its exams.
      </p>

      <h2 id="requirements">Requirements</h2>
      <p>You qualify in one of two ways:</p>
      <ul>
        <li>you have one year of experience in accessibility, or</li>
        <li>you are in a new or changing role that includes some responsibility for accessibility.</li>
      </ul>
      <p>
        No degree and no course is required. With less than a year of experience, you are asked to describe your background and why you want the credential. Write the application yourself: if any part is copied word for word from another applicant, IAAP rejects both and neither person can apply again for six months. The exam is offered in {exam.languages}. IAAP planned a Spanish pilot for autumn 2026, and we found no statement yet that Spanish is now offered regularly.
      </p>

      <h2 id="format">Format and topics</h2>
      <DomainTable exam={exam} />
      <p>
        Every question has four choices. The exam is closed book and lasts 2 hours, which is about 72 seconds a question. The syllabus is IAAP&apos;s Body of Knowledge ({exam.bodyOfKnowledge}), a free PDF. Our <Link href={exam.studyGuide}>CPACC study guide</Link> goes through each domain and what to concentrate on.
      </p>

      <h2 id="apply">How to apply</h2>
      <ol>
        <li>Create an account on the IAAP website and open the Certification Portal.</li>
        <li>Choose CPACC and a session, and complete the application. Ask for extra time or other accommodations here. IAAP works on trust and does not ask for proof of a disability.</li>
        <li>Wait for approval. IAAP&apos;s pages give between three and five business days.</li>
        <li>Pay by card or invoice before the payment date of your session.</li>
        <li>Look for the email from Pearson, sent within five business days of payment, and book your slot. Accommodations other than extra time can take up to 10 business days to arrange.</li>
      </ol>

      <h2 id="exam-day">Exam day</h2>
      <p>You choose one of three ways to sit the exam:</p>
      <ul>
        <li><strong>Online from home.</strong> Run Pearson&apos;s system check in advance and log in 30 minutes early. You photograph your ID, your face and your desk, and a live proctor watches the whole session. Breaks have to be approved as an accommodation beforehand.</li>
        <li><strong>At a Pearson test center.</strong> There are more than 700 in 132 countries and territories. You may take a restroom break, but the clock keeps running.</li>
        <li><strong>At a hosted event,</strong> such as a conference. Arrive 15 minutes early. Here, time spent on a break is added back.</li>
      </ul>
      <p>If you use assistive technology, decide early between home and a test center, test the setup well before the day, and write down whom to call if it fails.</p>

      <h2 id="results">Results and passing score</h2>
      <p>
        You do not get a result on the day. IAAP releases results in the four to six weeks after the session closes; the table above has the dates. You see pass or fail, and for each domain whether you were above, near or below the standard. The scale runs from 200 to 800, and 600 passes. That is not 75%: IAAP does not publish how many correct answers a 600 takes.
      </p>

      <h2 id="retake">If you do not pass</h2>
      <p>
        You wait two exam sessions, apply again and pay the retake fee. The lower retake fee applies once, within a year of your first attempt. IAAP&apos;s own pages disagree on how often you can try again within a year: the handbook and the <a href={IAAP_SOURCES.examFaq}>general exam FAQ</a> say twice, while the CPACC FAQ says three times. Ask IAAP before you plan around the higher number. Use the domain feedback to choose what to study first.
      </p>

      <h2 id="worth-it">Is the CPACC worth it?</h2>
      <p>It is a good use of the money when:</p>
      <ul>
        <li>job adverts or tenders in your market name it, or a rule does. In India, for example, the securities regulator requires the organizations it supervises to have their platforms audited by <Link href="/research/sebi-digital-accessibility-2026">IAAP-certified professionals</Link>;</li>
        <li>you are moving into accessibility from another role and need to show that you know the field;</li>
        <li>your employer pays, or you want the CPWA later, which needs both CPACC and WAS.</li>
      </ul>
      <p>
        It is a poor fit if you expect it to prove that you can audit a website or write accessible code. It tests knowledge, not hands-on skill, and an employer who hires for testing will ask to see your work. Few laws ask an individual to hold it. If the choice is between this fee and your first real project, take the project.
      </p>

      <h2 id="prepare">How to prepare</h2>
      <p>
        IAAP suggests 5 to 10 hours a week for 6 to 8 weeks. Start with its free material: the <a href={exam.contentOutline}>content outline</a>, the <a href={exam.bodyOfKnowledgeUrl}>Body of Knowledge (PDF)</a> and its <a href={exam.sampleQuestions}>{exam.sampleCount} sample questions</a>. Then find out where you stand with practice questions, study the gaps, and sit at least one full-length paper against the clock before the day.
      </p>
      <PractiseBox exam={exam} />
      <p>
        You do not need a paid course to pass, ours included. The {courseFor(exam).name} (from {coursePrice(exam)}) saves time if you want the syllabus in short chapters with exams to practice on. No course can promise a pass.
      </p>
      <IndependenceNote exam={exam} />
    </GuideShell>
  )
}
