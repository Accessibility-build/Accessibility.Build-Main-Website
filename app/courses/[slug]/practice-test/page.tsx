import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { FreePracticeTest, FreeTestAnswer } from "@/components/courses/free-practice-test"
import { FaqSection, type FaqItem } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { COURSES } from "@/lib/courses/config"
import { FREE_TESTS, practiceTestRoute, TOPIC_LINKS } from "@/lib/courses/free-tests"
import cpaccCounts from "@/lib/courses/manifests/cpacc.json"
import wasCounts from "@/lib/courses/manifests/was.json"
import { IAAP_EXAMS } from "@/lib/data/iaap-exams"
import { clampDescription } from "@/lib/metadata"
import { formatUsd, lowestPrice, products } from "@/lib/products"

export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(FREE_TESTS).map((slug) => ({ slug }))
}

const COUNTS: Record<string, typeof cpaccCounts> = { "cpacc-crash-course": cpaccCounts, "was-crash-course": wasCounts }

function load(slug: string) {
  const test = FREE_TESTS[slug]
  const product = Object.values(products).find((p) => p.slug === slug)
  return test && product ? { test, product, counts: COUNTS[slug], exam: IAAP_EXAMS[test.exam], route: practiceTestRoute(slug) } : null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = load((await params).slug)
  if (!page) return {}
  const { test, route } = page
  const title = `${test.exam} Practice Test: ${test.questions.length} Free Questions`
  const description = clampDescription(`Take a free ${test.exam} practice test: ${test.questions.length} original questions in the exam's weighting, a timer you can change, a score by domain and an explanation for every answer. No sign-up.`)
  const images = [{ url: `/api/og?title=${encodeURIComponent(`Free ${test.exam} practice test`)}&section=Courses`, width: 1200, height: 630 }]
  const exam = test.exam.toLowerCase()
  return {
    title,
    description,
    keywords: [`${exam} practice test`, `${exam} practice exam`, `${exam} practice questions`, `${exam} mock test`, `${exam} sample questions`, `free ${exam} practice test`, `iaap ${exam} exam questions`],
    alternates: { canonical: route },
    openGraph: { title, description, url: route, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  }
}

const h2 = "text-2xl font-bold tracking-tight text-slate-950 dark:text-white"
const text = "max-w-[46rem] text-slate-700 dark:text-slate-300"
const link = "font-semibold text-blue-700 underline underline-offset-4 hover:decoration-2 dark:text-blue-300"

export default async function PracticeTestPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = load(slug)
  if (!page) notFound()
  const { test, product, counts, exam, route } = page
  const total = test.questions.length
  const byDomain = ([1, 2, 3] as const).map((d) => test.questions.filter((q) => q.d === d).length)
  const mock = COURSES[slug].exam.mock
  const price = formatUsd(lowestPrice(product))
  const pace = (minutes: number, questions: number) => `${Math.round((minutes * 60) / questions)} seconds`

  const rows: Array<[string, string, string, string]> = [
    ["Questions", String(total), String(exam.questions), `${counts.mockQuestions} in each full exam`],
    ["Standard time", `${test.minutes} minutes`, `${exam.minutes / 60} hours`, `${exam.minutes / 60} hours`],
    ["Time for each question", pace(test.minutes, total), pace(exam.minutes, exam.questions), pace(exam.minutes, counts.mockQuestions)],
    ...([1, 2, 3] as const).map((d): [string, string, string, string] => [`Domain ${["One", "Two", "Three"][d - 1]}`, `${byDomain[d - 1]} questions`, `${exam.weights[d - 1]}%`, `${mock[d - 1]} questions`]),
    ["Result", "At once, by domain, with explanations", "Pass or fail, with feedback by domain", "At once, by domain, with explanations"],
  ]

  const faqs: FaqItem[] = [
    { question: `Are these real ${test.exam} exam questions?`, answer: `No. IAAP keeps its exam content confidential, and we have not used or seen it. We wrote these ${total} questions for this page from IAAP's public Body of Knowledge. None is taken from an exam, and none tries to recreate one.` },
    { question: "Is this an official IAAP practice test?", answer: `No. Accessibility.build is independent: this test is not affiliated with, approved by or endorsed by IAAP. IAAP publishes a small set of ${test.exam} sample questions of its own on its website, and they are worth doing as well.` },
    { question: `What score do I need to pass the ${test.exam} exam?`, answer: "IAAP reports a scaled score from 200 to 800, and 600 is the passing mark. It does not say what share of the questions that takes, so no practice score can be turned into a pass or a fail. As our own rule of thumb, keep studying any domain where you score under 80% on questions you have not seen before." },
    { question: "Can I take the test with a screen reader or only a keyboard?", answer: "Yes. The questions are native radio buttons in labelled groups, each new question moves you to its heading, and the time left is read out only at 10 minutes, 5 minutes and 1 minute. You can also take longer or turn the timer off." },
    { question: "Do you store my answers?", answer: "No. Your answers stay in this page and are gone when you close or reload it, which is why the test has to be finished in one sitting." },
    { question: "Are these questions in your paid course?", answer: `No. The ${product.name} has ${counts.questions} other questions, two full mock exams with ${counts.mockQuestions} questions each, and a mixed exam that draws a new paper from the drills each time.` },
  ]

  return (
    <div className="min-h-screen bg-white pt-12 dark:bg-slate-950">
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Courses", url: "https://accessibility.build/courses" },
          { name: product.name, url: `https://accessibility.build${product.route}` },
          { name: "Free practice test", url: `https://accessibility.build${route}` },
        ]}
      />
      <nav aria-label="Breadcrumb" className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
        <ol className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 text-sm text-slate-600 sm:px-6 lg:px-8 dark:text-slate-300">
          <li><Link href="/" className="hover:text-blue-700 hover:underline dark:hover:text-blue-300">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href="/courses" className="hover:text-blue-700 hover:underline dark:hover:text-blue-300">Courses</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={product.route} className="hover:text-blue-700 hover:underline dark:hover:text-blue-300">{product.name}</Link></li>
          <li aria-hidden="true">/</li>
          <li><span aria-current="page" className="font-medium text-slate-900 dark:text-white">Free practice test</span></li>
        </ol>
      </nav>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 md:text-5xl dark:text-white">Free {test.exam} practice test</h1>
          <p className="mt-4 max-w-[52rem] text-lg text-slate-700 dark:text-slate-300">
            {total} original questions for the IAAP {test.exam} exam, with the same share for each domain and the same pace as the real thing. You get a score by domain and an explanation for every answer. It is free, and you do not need an account.
          </p>
          <p className="mt-3 max-w-[52rem] text-sm text-slate-600 dark:text-slate-400">Independent practice from Accessibility.build. Not affiliated with, approved by or endorsed by IAAP.</p>
        </header>

        <div className="mt-8">
          <FreePracticeTest
            test={test}
            topicLinks={Object.fromEntries(test.questions.flatMap((q) => (TOPIC_LINKS[q.topic] ? [[q.topic, TOPIC_LINKS[q.topic]]] : [])))}
            course={{ route: product.route, name: product.name, price, pitch: `The ${product.name} has ${counts.questions} other questions, two reserved mock exams at the full ${counts.mockQuestions} questions and ${exam.minutes / 60} hours, and exam conditions that hide the topic and keep the clock running, as on the day.` }}
          />
          <noscript><p className="mt-4 text-slate-700 dark:text-slate-300">The timed test needs JavaScript. All {total} questions and answers are also further down this page.</p></noscript>
        </div>

        <section aria-labelledby="compare" className="mt-16">
          <h2 id="compare" className={h2}>How this test compares with the exam</h2>
          <p className={`mt-3 ${text}`}>A short test is good for finding weak topics. It cannot show whether you can keep your concentration for {exam.minutes / 60} hours, so sit at least one full-length paper before the day.</p>
          <div role="region" aria-labelledby="compare-caption" tabIndex={0} className="relative mt-5 overflow-x-auto rounded-xl border border-slate-300 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-blue-700 dark:border-slate-700 dark:focus-visible:outline-blue-300">
            <table className="w-full min-w-[40rem] border-collapse text-left text-slate-700 dark:text-slate-300 [&_td]:border-t [&_td]:border-slate-200 [&_td]:px-4 [&_td]:py-3 dark:[&_td]:border-slate-800 [&_th]:px-4 [&_th]:py-3 [&_tbody_th]:border-t [&_tbody_th]:border-slate-200 dark:[&_tbody_th]:border-slate-800">
              <caption id="compare-caption" className="sr-only">This practice test, the IAAP {test.exam} exam and our full practice exams</caption>
              <thead className="bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-white">
                <tr><td className="!border-t-0"><span className="sr-only">Feature</span></td><th scope="col">This free test</th><th scope="col">The IAAP exam</th><th scope="col">Full exams in our course</th></tr>
              </thead>
              <tbody>
                {rows.map(([name, ...cells]) => <tr key={name}><th scope="row" className="font-semibold text-slate-900 dark:text-white">{name}</th>{cells.map((cell, k) => <td key={k}>{cell}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Exam format from <a href={exam.page} className={link}>IAAP&apos;s {test.exam} page</a>, checked {exam.checkedText}.</p>
        </section>

        <section aria-labelledby="next" className="mt-16 grid gap-6 lg:grid-cols-2">
          <h2 id="next" className={`${h2} lg:col-span-2`}>What to do with your result</h2>
          <div className="rounded-xl border border-slate-300 p-6 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Study the topics you missed</h3>
            <p className="mt-2 text-slate-700 dark:text-slate-300">Look past the total. Two wrong answers in one topic say more than five spread over the paper. Our <Link href={exam.studyGuide} className={link}>{test.exam} study guide</Link> gives the order to study in and what each section asks of you. For fees, dates and requirements, read <Link href={exam.guide} className={link}>{test.exam} certification explained</Link>.</p>
          </div>
          <div className="rounded-xl border border-slate-300 p-6 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Then sit a full paper</h3>
            <p className="mt-2 text-slate-700 dark:text-slate-300">The <Link href={product.route} className={link}>{product.name}</Link> (from {price}) has {counts.chapters} chapters, {counts.questions} questions and full practice exams you can sit under exam conditions. IAAP&apos;s own <a href={exam.sampleQuestions} className={link}>{test.exam} sample questions</a> are free, and so is its Body of Knowledge.</p>
          </div>
        </section>

        <section aria-labelledby="all" className="mt-16">
          <h2 id="all" className={h2}>All {total} questions with answers</h2>
          <p className={`mt-3 ${text}`}>The same questions without the timer, for reading or for revision after the test. Open a question to see its options, the right answer and the reason.</p>
          {([1, 2, 3] as const).map((d) => (
            <div key={d} className="mt-8">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{test.domains[d]}</h3>
              <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {test.questions.filter((q) => q.d === d).map((q) => (
                  <li key={q.id}>
                    <details className="group py-4">
                      <summary className="max-w-[56rem] cursor-pointer rounded-sm font-medium text-slate-900 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-blue-700 dark:text-white dark:focus-visible:outline-blue-300">{q.stem}</summary>
                      <div className="pl-5">
                        {q.code ? <pre role="region" aria-label={`Code: ${q.topic}`} tabIndex={0} className="mt-4 max-w-[52rem] overflow-x-auto rounded-lg border border-slate-400 bg-slate-50 p-4 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"><code>{q.code}</code></pre> : null}
                        <FreeTestAnswer question={q} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <div className="mt-16 max-w-5xl"><FaqSection faqs={faqs} /></div>
        <div className="mt-16"><RelatedContent excludeUrl={route} content={`iaap certification ${test.exam} study guide accessibility certification practice`} title="Related resources" /></div>
      </div>
    </div>
  )
}
