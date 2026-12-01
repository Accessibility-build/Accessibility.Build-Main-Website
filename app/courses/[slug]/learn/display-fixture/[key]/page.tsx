import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CourseOverview } from "@/components/courses/course-overview"
import { LessonView } from "@/components/courses/lesson-view"
import { getCourse } from "@/lib/courses/config"
import { getCourseChapter, getCourseMeta, getLessonQuestions } from "@/lib/courses/content"
import type { CourseProgressData } from "@/lib/courses/types"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Display settings test page", robots: { index: false, follow: false } }

/**
 * Test-only render target for scripts/courses/test-display-browser.mjs: a real lesson (or the
 * course overview, key "overview") with empty progress, so the display settings can be checked
 * in a real browser without signing in. It exists only on a local server started with
 * COURSE_DISPLAY_FIXTURE=1 and is always a 404 on Vercel.
 */
export default async function DisplayFixturePage({ params }: { params: Promise<{ slug: string; key: string }> }) {
  if (process.env.COURSE_DISPLAY_FIXTURE !== "1" || process.env.VERCEL) notFound()
  const { slug, key } = await params
  const course = getCourse(slug)
  const meta = course ? await getCourseMeta(slug) : null
  if (!course || !meta) notFound()
  const progress: CourseProgressData = {}
  const userId = "display-fixture"
  if (key === "overview") {
    return <CourseOverview course={course} meta={meta} progress={progress} userId={userId} firstName={null} teamLicence={null} examPassed={false} managedSeat />
  }
  const [chapter, questions] = await Promise.all([getCourseChapter(slug, key), getLessonQuestions(slug, key, course.kind === "skills" ? 6 : 3)])
  if (!chapter) notFound()
  return <LessonView slug={slug} userId={userId} lessonKey={key} course={course} meta={meta} chapter={chapter} progress={progress} hasTeam={false} questions={questions} />
}
