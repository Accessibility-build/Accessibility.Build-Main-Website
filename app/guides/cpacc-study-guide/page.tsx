import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import { IndependenceNote, PractiseBox } from "@/components/guides/iaap/exam-parts"
import type { FaqItem } from "@/components/seo/faq-section"
import { IAAP_EXAMS } from "@/lib/data/iaap-exams"

// Search demand (Dec 2026 autocomplete): "cpacc study guide", "cpacc study materials", "cpacc body of
// knowledge", "how to prepare for cpacc". Our own wording throughout: IAAP's outline and Body of
// Knowledge are copyrighted, so link to them and never paste from them.

const exam = IAAP_EXAMS.CPACC
const route = exam.studyGuide
const title = "CPACC Study Guide: What to Learn, and a 6-Week Plan"
const description = "A free CPACC study guide: what each domain asks of you, the points people mix up, a six-week plan with hours, and which official materials and practice tests to use."
const datePublished = "2026-12-29"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: ["cpacc study guide", "cpacc study materials", "cpacc body of knowledge", "how to prepare for cpacc exam", "cpacc exam preparation", "cpacc study plan", "cpacc exam topics"],
})

const faqs: FaqItem[] = [
  { question: "How long does it take to study for the CPACC?", answer: "IAAP suggests 5 to 10 hours a week for 6 to 8 weeks, so between 30 and 80 hours. If you already work in accessibility, plan for the lower end and put the time into the parts you never touch at work, often building standards and international law." },
  { question: "Is the Body of Knowledge enough to pass?", answer: "It is the syllabus, so nothing replaces it. It is also a dense 82-page reference with many links. Most people need to turn it into notes and test themselves with questions, because reading alone hides what you have not understood." },
  { question: "Which edition of the Body of Knowledge should I use?", answer: `The English edition dated ${exam.bodyOfKnowledge}. The CPACC page describes it as last updated in October 2023, and the version number covers later corrections. Download it from IAAP and not from a copy elsewhere.` },
  { question: "Do I need to learn the WCAG success criteria?", answer: "Not one by one. Know the four principles, what each one means and an example of meeting and failing it. The WAS exam is where individual criteria matter." },
  { question: "Are free CPACC practice questions any good?", answer: "They are good for finding gaps, if they come from the Body of Knowledge and explain the answer. Avoid any site that claims to have real exam questions: candidates agree not to share them, and using them can cost you the certification." },
]

const sections = [
  { id: "start", title: "Before you start" },
  { id: "domain-1", title: "Domain 1: disabilities" },
  { id: "domain-2", title: "Domain 2: universal design" },
  { id: "domain-3", title: "Domain 3: laws and management" },
  { id: "mixed-up", title: "Points people mix up" },
  { id: "plan", title: "A six-week plan" },
  { id: "practice", title: "How to use practice tests" },
  { id: "materials", title: "Study materials" },
]

export default function CpaccStudyGuidePage() {
  return (
    <GuideShell
      route={route}
      crumb="CPACC study guide"
      badge="Study guide"
      title={title}
      h1="CPACC study guide"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="cpacc study guide disability models universal design crpd ada equality act accessibility laws iaap exam"
      glance={{
        groups: [
          { kind: "done", title: "What you are preparing for", items: [`${exam.questions} questions in 2 hours, closed book`, "80 of them on disability and design", "20 on laws, standards and management"] },
          { kind: "todo", title: "What to do first", items: ["Download the Body of Knowledge", "Take a practice test before you study", "Block out 5 to 10 hours a week"] },
        ],
      }}
      nextStep={false}
      intro={
        <p>
          The CPACC covers a lot of ground, and most of the work is deciding where to spend your hours. This guide says in plain words what each domain asks of you, clears up the points people mix up most easily, and gives a six-week plan you can copy. Exam facts were checked on {exam.checkedText}.
        </p>
      }
    >
      <h2 id="start">Before you start</h2>
      <p>
        Take a short practice test on day one, before you read anything. It feels wrong and it saves the most time, because it shows which third of the syllabus you already know from work. Our <Link href={exam.practiceTest}>free CPACC practice test</Link> takes 30 minutes and gives a score for each domain.
      </p>
      <p>
        Then compare your weak spots with the weights. Domains 1 and 2 are 40% each and Domain 3 is 20%, so an hour on assistive technology is usually worth more than an hour on treaties. For fees, dates and the application, see <Link href={exam.guide}>CPACC certification, explained</Link>.
      </p>

      <h2 id="domain-1">Domain 1: disabilities, challenges and assistive technologies (40%)</h2>
      <p><strong>What it asks of you:</strong> to connect a person&apos;s situation with the barrier they meet and with what would help.</p>
      <ul>
        <li><strong>Models of disability.</strong> Know what each model blames and what it would fix. The medical model looks at the person, the social model at the surroundings, and the biopsychosocial model at both. Learn a strength and a weakness for each of the models.</li>
        <li><strong>Types of disability.</strong> For each type, learn typical barriers online and in buildings, and the tools and strategies people use. A table with those columns, written by you, is the best single study aid for this exam. Our pages on <Link href="/guides/cognitive-accessibility">cognitive accessibility</Link> and the <Link href="/tools/website-vision-simulator">vision simulator</Link> help here.</li>
        <li><strong>Numbers.</strong> Know the world estimate from the World Health Organization, about 1.3 billion people or 16%, and why national figures differ. Our <Link href="/research/disability-statistics">disability statistics</Link> page has the sources.</li>
        <li><strong>Etiquette.</strong> Ask before you help, speak to the person and not to the interpreter or companion, and follow the wording people choose for themselves.</li>
      </ul>

      <h2 id="domain-2">Domain 2: accessibility and universal design (40%)</h2>
      <p><strong>What it asks of you:</strong> to recognize a principle from an example, often one that has nothing to do with the web.</p>
      <ul>
        <li><strong>Accommodation or universal design.</strong> An accommodation is arranged for one person. Universal design works for many people from the start. Be ready to classify examples.</li>
        <li><strong>The seven principles of universal design.</strong> Learn the names, then find two objects at home for each. A lever door handle and an undo button will teach you more than the definitions.</li>
        <li><strong>The four WCAG principles.</strong> Perceivable, operable, understandable, robust. Take a barrier and say which principle it breaks. Our <Link href="/wcag">WCAG section</Link> is arranged by principle.</li>
        <li><strong>Buildings and public spaces.</strong> Routes, doors, signs, controls and alarms. People from web teams tend to skip this, which makes it an easy place to gain marks.</li>
        <li><strong>Universal Design for Learning and user experience.</strong> Offer more than one way to engage, to take in information and to show what you know. Know how usability, user experience and accessibility overlap.</li>
      </ul>

      <h2 id="domain-3">Domain 3: standards, laws and management strategies (20%)</h2>
      <p><strong>What it asks of you:</strong> to know what kind of instrument each one is, whom it binds and what it covers. You do not need article numbers for everything.</p>
      <ul>
        <li><strong>International.</strong> The Universal Declaration of Human Rights, the UN Convention on the Rights of Persons with Disabilities and the Marrakesh Treaty.</li>
        <li><strong>Regional.</strong> The EU Charter, the African Charter and the Inter-American convention on disability discrimination.</li>
        <li><strong>National.</strong> The Americans with Disabilities Act, the UK Equality Act 2010 and Ontario&apos;s law, plus rules for one field or for public buying. Our <Link href="/research/accessibility-laws">accessibility laws</Link> page and the <Link href="/tools/accessibility-law-finder">law finder</Link> give the wider picture.</li>
        <li><strong>Standards.</strong> What WCAG, EN 301 549 and Section 508 are, and how a law points to a standard.</li>
        <li><strong>Management.</strong> How an organization moves from fixing complaints to planning for accessibility. See <Link href="/guides/accessibility-maturity-model">accessibility maturity models</Link>.</li>
      </ul>

      <h2 id="mixed-up">Points people mix up</h2>
      <GuideTable caption="CPACC topics that are easy to confuse">
        <thead><tr><th scope="col">Do not confuse</th><th scope="col">With</th><th scope="col">The difference</th></tr></thead>
        <tbody>
          <tr><th scope="row">A declaration</th><td>A convention or treaty</td><td>The Universal Declaration of Human Rights sets out principles. A convention, such as the UN disability convention, binds the states that ratify it.</td></tr>
          <tr><th scope="row">Captions</th><td>Subtitles in another language</td><td>Captions include speech and other sounds that matter, for people who cannot hear them. Subtitles usually translate speech only.</td></tr>
          <tr><th scope="row">Equitable use</th><td>Flexibility in use</td><td>Equitable means the same design works for people with different abilities. Flexible means a person can choose how to use it.</td></tr>
          <tr><th scope="row">Ontarians with Disabilities Act, 2001</th><td>Accessibility for Ontarians with Disabilities Act, 2005</td><td>Two different laws. IAAP&apos;s content outline names the one from 2001.</td></tr>
          <tr><th scope="row">WCAG</th><td>A law</td><td>WCAG is a technical standard. It binds you when a law, contract or policy points to it.</td></tr>
          <tr><th scope="row">Usability</th><td>Accessibility</td><td>A product can be pleasant for most people and still shut out someone who uses a screen reader.</td></tr>
        </tbody>
      </GuideTable>

      <h2 id="plan">A six-week plan</h2>
      <p>At 6 to 8 hours a week, this comes to about 40 to 50 hours. With less time, stretch it to eight weeks and keep the order.</p>
      <GuideTable caption="Six-week CPACC study plan">
        <thead><tr><th scope="col">Week</th><th scope="col">Study</th><th scope="col">Finish the week with</th></tr></thead>
        <tbody>
          <tr><th scope="row">1</th><td>Practice test first. Then models of disability, vision, hearing and deafblindness.</td><td>Your table of barriers and tools, half filled</td></tr>
          <tr><th scope="row">2</th><td>Speech, mobility, cognitive, seizure and psychological disabilities. Statistics and etiquette.</td><td>The full table, and questions on Domain 1</td></tr>
          <tr><th scope="row">3</th><td>Accommodation and universal design, the seven principles, benefits of accessibility.</td><td>Two objects for each principle</td></tr>
          <tr><th scope="row">4</th><td>WCAG principles, buildings, Universal Design for Learning, usability.</td><td>Questions on Domain 2</td></tr>
          <tr><th scope="row">5</th><td>Conventions, national laws, buying rules, standards, management.</td><td>One page of notes on laws, and questions on Domain 3</td></tr>
          <tr><th scope="row">6</th><td>A full 100-question exam against the clock. Study what it shows. Repeat once.</td><td>No new topics in the last two days</td></tr>
        </tbody>
      </GuideTable>

      <h2 id="practice">How to use practice tests</h2>
      <ul>
        <li><strong>Read every explanation,</strong> also for the questions you got right. A lucky guess is a gap you have not seen yet.</li>
        <li><strong>Write down the topic, not the question.</strong> Remembering an answer teaches you nothing about the next question.</li>
        <li><strong>Practice the pace.</strong> You have about 72 seconds for each question. Answer, flag what you doubt and move on.</li>
        <li><strong>Sit at least one full paper without a break.</strong> Two hours of reading is tiring, and it is better to find that out at home.</li>
        <li><strong>Do not turn a percentage into a promise.</strong> IAAP uses a scaled score and does not publish the share you need. We suggest you keep studying any domain where you score under 80% on questions that are new to you.</li>
      </ul>
      <PractiseBox exam={exam} />

      <h2 id="materials">Study materials</h2>
      <ul>
        <li><a href={exam.bodyOfKnowledgeUrl}>CPACC Body of Knowledge (PDF)</a>, free from IAAP. It is also available as Word, ePub and audio on the <a href={exam.page}>CPACC page</a>.</li>
        <li><a href={exam.contentOutline}>CPACC content outline</a>, the shortest list of what can be asked.</li>
        <li><a href={exam.sampleQuestions}>{exam.sampleCount} sample questions from IAAP</a>.</li>
        <li>The Princeton University CPACC preparation course, free for IAAP members.</li>
        <li><a href="https://www.w3.org/WAI/people-use-web/">How People with Disabilities Use the Web</a> from W3C, with stories that make Domain 1 easier to remember.</li>
      </ul>
      <p>IAAP lists its approved preparation providers on the same page. Some of them offer their courses free to people with disabilities.</p>
      <IndependenceNote exam={exam} />
    </GuideShell>
  )
}
