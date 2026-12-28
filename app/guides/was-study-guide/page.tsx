import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import { IndependenceNote, PractiseBox } from "@/components/guides/iaap/exam-parts"
import type { FaqItem } from "@/components/seo/faq-section"
import { IAAP_EXAMS } from "@/lib/data/iaap-exams"

// Search demand (Dec 2026 autocomplete): "was study guide", "iaap was exam questions", "was body of
// knowledge". Our own wording throughout: IAAP's outline and Body of Knowledge are copyrighted.

const exam = IAAP_EXAMS.WAS
const route = exam.studyGuide
const title = "WAS Study Guide: IAAP Exam Topics and an 8-Week Plan"
const description = "A free study guide for the IAAP Web Accessibility Specialist (WAS) exam: what each domain asks of you, hands-on exercises, points people mix up and an eight-week plan."
const datePublished = "2026-12-29"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: ["was study guide", "iaap was exam preparation", "web accessibility specialist study guide", "was body of knowledge", "iaap was exam questions", "was exam topics", "was certification study materials"],
})

const faqs: FaqItem[] = [
  { question: "How long should I study for the WAS?", answer: "IAAP suggests 5 to 10 hours a week for 6 to 8 weeks. That assumes the three to five years of hands-on work it asks for. If one of the three areas is new to you, add time for practice and not only for reading." },
  { question: "Do I need to memorize all WCAG success criteria?", answer: "Know every Level A and AA criterion well enough to match it to a described problem: its number, name and level, and what does and does not fail it. One of IAAP's own sample questions asks you to choose the criterion that a form fails. For Level AAA, know what the level means and a few examples." },
  { question: "Should I study WCAG 2.1 or 2.2?", answer: `Study 2.2, and know what it added and removed. The English Body of Knowledge (${exam.bodyOfKnowledge}) covers 2.2, 2.1 and 2.0. Some of IAAP's sample questions still mention 2.1.` },
  { question: "Which screen readers should I know?", answer: "Learn one well on a computer, such as NVDA, and one on a phone, such as VoiceOver or TalkBack. Know which browsers each is usually paired with, and why results differ between them." },
  { question: "Is WCAG 3 in the exam?", answer: "The Body of Knowledge that IAAP publishes is based on WCAG 2. WCAG 3 is still a working draft." },
]

const sections = [
  { id: "start", title: "Before you start" },
  { id: "domain-1", title: "Domain 1: building" },
  { id: "domain-2", title: "Domain 2: finding issues" },
  { id: "domain-3", title: "Domain 3: fixing" },
  { id: "exercises", title: "Six exercises worth your time" },
  { id: "mixed-up", title: "Points people mix up" },
  { id: "plan", title: "An eight-week plan" },
  { id: "materials", title: "Study materials" },
]

export default function WasStudyGuidePage() {
  return (
    <GuideShell
      route={route}
      crumb="WAS study guide"
      badge="Study guide"
      title={title}
      h1="WAS study guide"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="iaap was study guide wcag 2.2 aria screen reader testing audit keyboard web accessibility specialist"
      glance={{
        groups: [
          { kind: "done", title: "What you are preparing for", items: [`${exam.questions} questions in 2 hours, closed book`, "60 of them on building and testing", "15 on fixing and prioritizing"] },
          { kind: "todo", title: "What to do first", items: ["Check that you meet the experience rule", "Take a practice test before you study", "Pick one real website to practice on"] },
        ],
      }}
      nextStep={false}
      intro={
        <p>
          The WAS rewards people who have done the work. This guide says what each domain asks of you, gives exercises on real pages, and sets out an eight-week plan that is half practice. Exam facts were checked on {exam.checkedText}.
        </p>
      }
    >
      <h2 id="start">Before you start</h2>
      <p>
        First, make sure you can apply. IAAP asks for three to five years of your own work writing, testing and fixing accessible code. The details are in <Link href={exam.guide}>WAS certification, explained</Link>.
      </p>
      <p>
        Then find your weak side. Developers usually lose marks on testing methods, and testers on scripting and ARIA. The <Link href={exam.practiceTest}>free WAS practice test</Link> takes 40 minutes and shows a score for each domain.
      </p>

      <h2 id="domain-1">Domain 1: creating accessible web solutions (40%)</h2>
      <p><strong>What it asks of you:</strong> to know what makes a page or a component work, and which standard says so.</p>
      <ul>
        <li><strong>The standards and their limits.</strong> WCAG 2.2, WAI-ARIA, ATAG and EN 301 549. Know what is normative and what only informs, and what conformance requires of a whole page. Start with our <Link href="/wcag">WCAG 2.2 section</Link>.</li>
        <li><strong>Scripting as a concept.</strong> What happens to focus when content is added or removed, which events depend on a mouse, and why a time limit is a barrier.</li>
        <li><strong>Interactive components.</strong> The expected keys for tabs, menus, dialogs, comboboxes and sliders. Our <Link href="/guides">component guides</Link> have working demos for each.</li>
        <li><strong>ARIA.</strong> Roles, states and properties, where names come from, and when to use none of it. Read <Link href="/guides/using-aria">how to use ARIA</Link>.</li>
        <li><strong>Standard or custom controls.</strong> What a native element gives you free, and what you take on when you replace it.</li>
        <li><strong>Single page applications.</strong> Titles, focus and announcements when the view changes without a page load. See <Link href="/guides/focus-management">focus management</Link>.</li>
        <li><strong>How people browse.</strong> Moving by headings and landmarks, magnification, speech input and switches.</li>
      </ul>

      <h2 id="domain-2">Domain 2: identifying accessibility issues (40%)</h2>
      <p><strong>What it asks of you:</strong> to choose the right test, read the result correctly and link it to the right criterion.</p>
      <ul>
        <li><strong>Automated and manual tools.</strong> What a scanner can prove, what it can only suspect, and what it never sees. Our <Link href="/research/accessibility-testing-tools-benchmark">testing tools benchmark</Link> shows how far results differ.</li>
        <li><strong>Testing with assistive technology.</strong> Which keys do what, which browser goes with which screen reader, and how to tell a page fault from a screen reader quirk. See <Link href="/guides/screen-reader-testing">screen reader testing</Link>.</li>
        <li><strong>Method.</strong> How to choose a sample of pages and why a process has to be tested from start to end. W3C describes this in WCAG-EM.</li>
        <li><strong>Quality over the whole project.</strong> What belongs in design review, code review, automated checks and user testing.</li>
        <li><strong>Impact on people.</strong> Who is affected by a problem, including people with low vision, people with cognitive disabilities and people on touch screens.</li>
      </ul>

      <h2 id="domain-3">Domain 3: remediating issues (20%)</h2>
      <p><strong>What it asks of you:</strong> to decide what to fix first and what to recommend. It is a fifth of the exam and the part people study least.</p>
      <ul>
        <li><strong>Priority.</strong> Weigh the effect on users, how often the problem occurs, legal risk and effort. A Level A failure is not always more urgent than a Level AA one.</li>
        <li><strong>The fix.</strong> Prefer the repair that removes the cause in a shared component. Know when to patch and when to rebuild.</li>
        <li><strong>Buying software.</strong> What to ask a vendor for, and how to read a <Link href="/guides/vpat-accessibility-conformance-report">VPAT or conformance report</Link>.</li>
      </ul>

      <h2 id="exercises">Six exercises worth your time</h2>
      <ol>
        <li><strong>Unplug the mouse for an hour.</strong> Do your normal work. Note every point where focus disappears or a control cannot be reached.</li>
        <li><strong>Buy something with a screen reader and the screen off.</strong> Stop before you pay. Write down what you expected to hear and what you heard.</li>
        <li><strong>Break a component on purpose.</strong> Take a working dialog, remove one feature at a time (its name, the focus move, Escape) and record what changes for the user.</li>
        <li><strong>Scan, then check.</strong> Run a scanner on a page, then test the page by hand. List what the tool missed and what it reported wrongly. Our <Link href="/tools/url-accessibility-auditor">URL auditor</Link> can do the first half.</li>
        <li><strong>Write ten findings.</strong> For each: the criterion with its level, who is affected, how to reproduce it, and the fix. This covers all three domains at once.</li>
        <li><strong>Rank them.</strong> Put your ten findings in order and defend the order to a colleague.</li>
      </ol>

      <h2 id="mixed-up">Points people mix up</h2>
      <GuideTable caption="WAS topics that are easy to confuse">
        <thead><tr><th scope="col">Do not confuse</th><th scope="col">With</th><th scope="col">The difference</th></tr></thead>
        <tbody>
          <tr><th scope="row">A technique</th><td>A success criterion</td><td>Only criteria and the conformance requirements are normative. A technique is one way to meet a criterion, so not using it is not a failure.</td></tr>
          <tr><th scope="row">aria-label</th><td>aria-describedby</td><td>The first gives an element its name. The second adds a description that comes after the name.</td></tr>
          <tr><th scope="row">ARIA</th><td>Behavior</td><td>ARIA changes what assistive technology is told. It adds no keyboard support and moves no focus.</td></tr>
          <tr><th scope="row">On Focus (3.2.1)</th><td>On Input (3.2.2)</td><td>One is about what happens when a control receives focus, the other about what happens when its value changes.</td></tr>
          <tr><th scope="row">Contrast (Minimum) (1.4.3)</th><td>Non-text Contrast (1.4.11)</td><td>Text needs 4.5 to 1, or 3 to 1 when large. Parts of controls and graphics that carry meaning need 3 to 1.</td></tr>
          <tr><th scope="row">Conformance level</th><td>Severity</td><td>A, AA and AAA do not rank how badly a failure hurts a user on your page.</td></tr>
          <tr><th scope="row">4.1.1 Parsing in WCAG 2.1</th><td>WCAG 2.2</td><td>WCAG 2.2 removed the criterion as obsolete.</td></tr>
        </tbody>
      </GuideTable>

      <h2 id="plan">An eight-week plan</h2>
      <p>This assumes 6 to 8 hours a week, about half of it on a real website.</p>
      <GuideTable caption="Eight-week WAS study plan">
        <thead><tr><th scope="col">Week</th><th scope="col">Study</th><th scope="col">Practice</th></tr></thead>
        <tbody>
          <tr><th scope="row">1</th><td>Practice test. Structure of WCAG 2.2 and conformance.</td><td>Exercise 1, without a mouse</td></tr>
          <tr><th scope="row">2</th><td>Perceivable and operable criteria, A and AA.</td><td>Test one page against them</td></tr>
          <tr><th scope="row">3</th><td>Understandable and robust criteria. ATAG and EN 301 549 in outline.</td><td>Test one form from start to end</td></tr>
          <tr><th scope="row">4</th><td>ARIA, names, component patterns.</td><td>Exercise 3, break a dialog</td></tr>
          <tr><th scope="row">5</th><td>Scripts, focus, single page applications. How people browse.</td><td>Exercise 2, screen off</td></tr>
          <tr><th scope="row">6</th><td>Tools, methods, sampling, quality in the project.</td><td>Exercise 4, scan and check</td></tr>
          <tr><th scope="row">7</th><td>Priorities, fixes, buying software.</td><td>Exercises 5 and 6, write and rank</td></tr>
          <tr><th scope="row">8</th><td>A full 75-question exam against the clock. Study what it shows. Repeat once.</td><td>No new topics in the last two days</td></tr>
        </tbody>
      </GuideTable>
      <PractiseBox exam={exam} />

      <h2 id="materials">Study materials</h2>
      <ul>
        <li><a href={exam.bodyOfKnowledgeUrl}>WAS Body of Knowledge (PDF)</a>, free from IAAP.</li>
        <li><a href={exam.contentOutline}>WAS content outline</a> and IAAP&apos;s <a href={exam.sampleQuestions}>{exam.sampleCount} sample questions</a>.</li>
        <li><a href="https://www.w3.org/WAI/WCAG22/Understanding/">Understanding WCAG 2.2</a>, the best source when two criteria look alike.</li>
        <li><a href="https://www.w3.org/WAI/ARIA/apg/">ARIA Authoring Practices Guide</a> for component patterns and keys.</li>
        <li><a href="https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/">WCAG-EM</a> for planning an evaluation.</li>
      </ul>
      <p>IAAP lists its approved preparation providers on the <a href={exam.page}>WAS page</a>. Deque offers its WAS preparation course free to people with disabilities.</p>
      <IndependenceNote exam={exam} />
    </GuideShell>
  )
}
