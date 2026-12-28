import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { CourseShell } from "@/components/courses/course-shell"
import { PracticeApp } from "@/components/courses/practice-app"
import { requireCourseAccess } from "@/lib/courses/access"
import { getCourse } from "@/lib/courses/config"
import { getCourseBank, getCourseMeta } from "@/lib/courses/content"
import { buildOutline } from "@/lib/courses/outline"
import { practiceStart, type PracticeSearchParams } from "@/lib/courses/practice-start"
import { getCourseProgress } from "@/lib/courses/progress"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return { title: `${getCourse(slug)?.title ?? "Course"}: practice`, robots: { index: false, follow: false } }
}

export default async function PracticePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<PracticeSearchParams>
}) {
  const { slug } = await params
  const sp = await searchParams
  const course = getCourse(slug)
  if (!course) notFound()
  // Skills courses have no practice area: lessons carry their own checks.
  if (course.kind === "skills") redirect(course.homeRoute)
  const query = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string")).toString()
  const access = await requireCourseAccess(slug, `${course.homeRoute}/practice${query ? `?${query}` : ""}`)
  const [meta, bank, progress] = await Promise.all([getCourseMeta(slug), getCourseBank(slug), getCourseProgress(access.viewer.userId, slug)])
  if (!meta) notFound()

  const start = practiceStart(sp, meta.sections)
  const outline = buildOutline(meta, progress)

  return (
    <CourseShell
      title={course.title}
      homeRoute={course.homeRoute}
      outline={outline}
      view={start.view === "flashcards" ? "flashcards" : "practice"}
      hasTeam={access.ownedLicences.some((l) => l.licenceType === "team")}
    >
      <div className="min-w-0 w-full">
        <PracticeApp
          slug={slug}
          userId={access.viewer.userId}
          edition={meta.edition}
          courseTitle={course.title}
          exam={course.exam}
          sections={meta.sections}
          questions={bank.questions}
          flashcards={bank.flashcards}
          initial={progress}
          start={start}
        />
      </div>
    </CourseShell>
  )
}
