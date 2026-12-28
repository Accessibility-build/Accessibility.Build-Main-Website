import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CourseShell } from "@/components/courses/course-shell"
import { ExamApp } from "@/components/courses/exam-app"
import { PreviewNotice } from "@/components/courses/preview-notice"
import { requireCourseAccess } from "@/lib/courses/access"
import { getCourse, UNTIMED_DAYS } from "@/lib/courses/config"
import { getCourseBank, getCourseChapters, getCourseMeta } from "@/lib/courses/content"
import { buildOutline, lessonForSection, lessonHeadings } from "@/lib/courses/outline"
import { getCourseProgress } from "@/lib/courses/progress"
import { certificateProgress } from "@/lib/courses/certificate-rules"
import { examTimeOptions, finalizeExpired, getExamOverview, getRenewalOverview } from "@/lib/courses/exam"

export const dynamic = "force-dynamic"

interface PageProps { params: Promise<{ slug: string }>; searchParams: Promise<{ mode?: string }> }

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug }, { mode }] = await Promise.all([params, searchParams])
  const course = getCourse(slug)
  return { title: `${course?.title ?? "Course"}: ${mode === "renewal" && course?.certificate ? "update" : "final"} exam`, robots: { index: false, follow: false } }
}

export default async function CourseExamPage({ params, searchParams }: PageProps) {
  const [{ slug }, sp] = await Promise.all([params, searchParams])
  const course = getCourse(slug)
  if (!course?.finalExam) notFound()
  const access = await requireCourseAccess(slug, `${course.homeRoute}/exam`)
  // An attempt whose time ran out may make lessons unread, so it is marked before progress is read.
  if (!access.preview) await finalizeExpired(access.viewer.userId, course)
  const [meta, progress] = await Promise.all([getCourseMeta(slug), getCourseProgress(access.viewer.userId, slug)])
  if (!meta) notFound()
  if (access.preview) {
    return (
      <CourseShell title={course.title} homeRoute={course.homeRoute} outline={buildOutline(meta, progress)} view="exam" hasTeam={false}>
        <PreviewNotice until={access.preview.expiresAt} locked="exam" homeRoute={course.homeRoute} className="mx-auto max-w-3xl" />
      </CourseShell>
    )
  }
  const renewalMode = sp.mode === "renewal" && Boolean(course.certificate)
  const [overview, renewal] = await Promise.all([getExamOverview(access.viewer.userId, course), renewalMode ? getRenewalOverview(access.viewer.userId, course) : Promise.resolve(null)])
  const status = certificateProgress(meta, progress)
  // Which lesson teaches each exam topic, and where its sections start, so a result can link to what to reread.
  const anchors = new Map((await getCourseChapters(slug)).map((c) => [c.key, Object.fromEntries(lessonHeadings(c.blocks, `c${c.number}`).map((h) => [h.text, h.id]))]))
  const sectionLessons = Object.fromEntries(meta.sections.flatMap((s) => {
    const lesson = lessonForSection(meta.chapters, s.ref)
    return lesson ? [[s.ref, { title: lesson.title, href: `${course.homeRoute}/chapters/${lesson.key}`, anchors: anchors.get(lesson.key) ?? {} }]] : []
  }))
  const hasReadiness = !renewalMode && (await getCourseBank(slug)).questions.some((q) => q.use === "readiness")
  return (
    <CourseShell title={course.title} homeRoute={course.homeRoute} outline={buildOutline(meta, progress)} view="exam" hasTeam={access.ownedLicences.some((l) => l.licenceType === "team")}>
      <ExamApp
        // The address differs only in its query, so without a key an update exam paper would stay on the final exam's page.
        key={renewalMode ? "renewal" : "final"}
        slug={slug}
        homeRoute={course.homeRoute}
        exam={course.finalExam}
        timeOptions={examTimeOptions(renewalMode ? course.certificate!.renewal.minutes : course.finalExam.minutes)}
        sectionTitles={Object.fromEntries(meta.sections.map((s) => [s.ref, s.title]))}
        sectionLessons={sectionLessons}
        untimedDays={UNTIMED_DAYS}
        questionCount={course.finalExam.questions}
        courseComplete={status.eligible}
        remaining={{ lessons: status.remainingLessons.length, activities: status.remainingActivities.length }}
        readinessHref={hasReadiness ? `${course.homeRoute}/readiness` : undefined}
        initial={overview}
        mode={renewalMode ? "renewal" : "final"}
        renewal={renewal && course.certificate ? { overview: renewal, rules: course.certificate.renewal } : undefined}
      />
    </CourseShell>
  )
}
