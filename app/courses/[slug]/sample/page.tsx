import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { LessonReading } from "@/components/courses/lesson-reading"
import { CourseSources } from "@/components/courses/course-sources"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { getCourse } from "@/lib/courses/config"
import { withoutAuditSolutions } from "@/lib/courses/audit-svg"
import { getCourseChapter, getCourseMeta } from "@/lib/courses/content"
import { clampDescription } from "@/lib/metadata"

// One complete lesson, free to read, so people can judge a course before paying for it. The text comes from
// the private course store when the page is asked for. It is never prerendered, because the assistant's
// index is built from prerendered pages and is committed to the public repository.
export const dynamic = "force-dynamic"

const SAMPLES: Record<string, string> = { "accessible-design": "focus-indicators" }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const course = getCourse(slug)
  if (!course || !SAMPLES[slug]) return {}
  const title = "Focus Indicators: A Free Accessible Design Lesson"
  const description = clampDescription(`Read a complete lesson from ${course.title}: how to design focus indicators people can see, what WCAG 2.2 requires, with drawings and an interactive tool.`)
  return { title, description, alternates: { canonical: `${course.salesRoute}/sample` }, openGraph: { title, description, url: `${course.salesRoute}/sample`, type: "article" } }
}

export default async function SampleLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const course = getCourse(slug)
  const key = SAMPLES[slug]
  if (!course || !key) notFound()
  const [chapter, meta] = await Promise.all([getCourseChapter(slug, key), getCourseMeta(slug)])
  if (!chapter || !meta) notFound()
  const link = "font-semibold text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"
  const buy = "inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
  return (
    <div className="min-h-screen bg-white pt-12 dark:bg-slate-950">
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Courses", url: "https://accessibility.build/courses" }, { name: course.title, url: `https://accessibility.build${course.salesRoute}` }, { name: "Sample lesson", url: `https://accessibility.build${course.salesRoute}/sample` }]} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Free sample lesson</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white md:text-4xl">{chapter.title}</h1>
        <p className="mt-4 max-w-[46rem] text-lg text-slate-700 dark:text-slate-300">
          This is lesson {chapter.number} of {meta.chapters.length} in <Link href={course.salesRoute} className={link}>{course.title}</Link>, complete and unchanged. In the course it is followed by short feedback questions, private notes and a study coach.
        </p>
        <article className="mt-8 min-w-0">
          <LessonReading blocks={withoutAuditSolutions(chapter.blocks)} idPrefix="sample" skills={course.kind === "skills"} sample />
          <CourseSources sources={chapter.sources} slug={slug} item={chapter.key} />
        </article>
        <section aria-labelledby="sample-next" className="mt-12 max-w-[46rem] rounded-xl border border-slate-300 p-6 dark:border-slate-700">
          <h2 id="sample-next" className="text-xl font-bold text-slate-900 dark:text-white">Want the other {meta.chapters.length - 1} lessons?</h2>
          <p className="mt-2 text-slate-700 dark:text-slate-300">The course goes on to target size, keyboard order, forms, mobile apps, content, data and handoff, and ends in a capstone project and an exam.</p>
          <p className="mt-5"><Link href={course.salesRoute} className={buy}>See the whole course</Link></p>
        </section>
      </div>
    </div>
  )
}
