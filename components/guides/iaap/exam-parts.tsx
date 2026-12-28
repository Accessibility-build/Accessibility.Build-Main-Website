import Link from "next/link"
import { GuideTable } from "@/components/guides/guide-shell"
import { IAAP_SESSIONS, IAAP_SOURCES, usd, type IaapExam } from "@/lib/data/iaap-exams"
import cpaccCounts from "@/lib/courses/manifests/cpacc.json"
import wasCounts from "@/lib/courses/manifests/was.json"
import { formatUsd, lowestPrice, products } from "@/lib/products"

/** Pieces the IAAP certification and study guides share. Every number comes from lib/data/iaap-exams.ts. */

export const courseFor = (exam: IaapExam) => (exam.code === "CPACC" ? products.cpaccCrashCourse : products.wasCrashCourse)
export const countsFor = (exam: IaapExam) => (exam.code === "CPACC" ? cpaccCounts : wasCounts)
export const coursePrice = (exam: IaapExam) => formatUsd(lowestPrice(courseFor(exam)))

const strongLink = "font-semibold text-blue-700 underline underline-offset-4 hover:decoration-2 dark:text-blue-300"

export function FeeTable({ exams }: { exams: IaapExam[] }) {
  const rows: Array<[string, keyof IaapExam["fee"]]> = [["Standard", "standard"], ["IAAP member", "member"], ["Emerging or developing economy", "emerging"]]
  const both = exams.length > 1
  return (
    <GuideTable caption={`${exams.map((e) => e.code).join(" and ")} exam fees in US dollars, checked ${exams[0].checkedText}`}>
      <thead>
        <tr>
          <th scope="col">Rate</th>
          {exams.map((e) => <th key={e.code} scope="col">{both ? `${e.code} exam` : "Exam"}</th>)}
          {exams.map((e) => <th key={e.code} scope="col">{both ? `${e.code} retake` : "Retake"}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, key]) => (
          <tr key={key}>
            <th scope="row">{label}</th>
            {exams.map((e) => <td key={e.code}>{usd(e.fee[key])}</td>)}
            {exams.map((e) => <td key={e.code}>{usd(e.retakeFee[key])}</td>)}
          </tr>
        ))}
      </tbody>
    </GuideTable>
  )
}

export function SessionTable() {
  return (
    <GuideTable caption="IAAP exam sessions in 2027">
      <thead>
        <tr><th scope="col">2027 session</th><th scope="col">Exams taken</th><th scope="col">Applications open</th><th scope="col">Pay by</th><th scope="col">Results sent</th></tr>
      </thead>
      <tbody>
        {IAAP_SESSIONS.map((s) => (
          <tr key={s.name}><th scope="row">{s.name}</th><td>{s.exams}</td><td>{s.applyFrom} to {s.applyBy}</td><td>{s.payBy}</td><td>{s.results}</td></tr>
        ))}
      </tbody>
    </GuideTable>
  )
}

export function DomainTable({ exam }: { exam: IaapExam }) {
  return (
    <GuideTable caption={`${exam.code} exam domains and their share of the ${exam.questions} questions`}>
      <thead><tr><th scope="col">Domain</th><th scope="col">Share of the exam</th><th scope="col">About how many questions</th></tr></thead>
      <tbody>
        {exam.domains.map((name, k) => <tr key={name}><th scope="row">{k + 1}. {name}</th><td>{exam.weights[k]}%</td><td>{(exam.questions * exam.weights[k]) / 100}</td></tr>)}
      </tbody>
    </GuideTable>
  )
}

/** Our own next steps: the free test first, then the paid course with its price. */
export function PractiseBox({ exam }: { exam: IaapExam }) {
  const course = courseFor(exam)
  const counts = countsFor(exam)
  return (
    <aside aria-labelledby={`practise-${exam.code}`} className="not-prose my-8 rounded-xl border border-slate-300 bg-slate-50 p-6 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
      <h3 id={`practise-${exam.code}`} className="text-lg font-bold text-slate-900 dark:text-white">Practice for the {exam.code} exam</h3>
      <ul className="mt-3 space-y-3">
        <li><Link href={exam.practiceTest} className={strongLink}>Free {exam.code} practice test</Link>: 25 original questions at the pace of the exam, with every answer explained. No account needed.</li>
        <li><Link href={course.route} className={strongLink}>{course.name}, from {coursePrice(exam)}</Link>: {counts.chapters} chapters, {counts.questions} questions, {counts.flashcards} flashcards and full {exam.questions}-question exams under exam conditions.</li>
      </ul>
    </aside>
  )
}

export function IndependenceNote({ exam }: { exam?: IaapExam }) {
  return (
    <p>
      Accessibility.build is independent. We are not affiliated with, approved by or endorsed by IAAP, and we are not an IAAP Approved Certification Preparation Provider. Facts on this page were read from IAAP&apos;s own{" "}
      {exam ? <a href={exam.page}>{exam.code} page</a> : <a href={IAAP_SOURCES.cpwa}>certification pages</a>} and its{" "}
      <a href={IAAP_SOURCES.handbook}>Professional Certification Handbook (PDF)</a>. IAAP can change fees, dates and rules at any time, so check its pages before you pay.
    </p>
  )
}
