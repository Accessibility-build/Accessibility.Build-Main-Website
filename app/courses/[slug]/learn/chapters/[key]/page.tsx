import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LessonView } from "@/components/courses/lesson-view"
import { requireCourseAccess } from "@/lib/courses/access"
import { getCourse } from "@/lib/courses/config"
import { getCourseChapter, getCourseMeta, getLessonQuestions } from "@/lib/courses/content"
import { lessonSections } from "@/lib/courses/outline"
import { getCourseProgress } from "@/lib/courses/progress"

export const dynamic = "force-dynamic"

/** Started early; a redirect before it is awaited must not leave an unhandled rejection. */
function early<T>(p: Promise<T>) {
  p.catch(() => {})
  return p
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; key: string }> }): Promise<Metadata> {
  const { slug, key } = await params
  const course = getCourse(slug)
  const meta = course ? await getCourseMeta(slug) : null
  const c = meta?.chapters.find((x) => x.key === key)
  return { title: c ? `Lesson ${c.number}: ${c.title}` : course?.title ?? "Course", robots: { index: false, follow: false } }
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string; key: string }> }) {
  const { slug, key } = await params
  const course = getCourse(slug)
  if (!course) notFound()
  // Content reads start before the access check so they share its round trip; nothing is sent unless access passes.
  const metaP = early(getCourseMeta(slug))
  const chapterP = early(getCourseChapter(slug, key))
  const questionsP = early(getLessonQuestions(slug, key, course.kind === "skills" ? 6 : 3))
  const access = await requireCourseAccess(slug, `${course.homeRoute}/chapters/${key}`)
  const [meta, chapter, progress, lessonQuestions] = await Promise.all([metaP, chapterP, getCourseProgress(access.viewer.userId, slug), questionsP])
  if (!meta || !chapter) notFound()

  const refs = new Set(lessonSections(chapter.objectiveRefs ?? chapter.outlineRef, meta).map((section) => section.ref))
  const questions = refs.size ? lessonQuestions : []

  const hasTeam = access.ownedLicences.some((l) => l.licenceType === "team")
  return <LessonView slug={slug} userId={access.viewer.userId} lessonKey={key} course={course} meta={meta} chapter={chapter} progress={progress} hasTeam={hasTeam} questions={questions} />
}
