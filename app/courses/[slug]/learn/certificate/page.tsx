import type { Metadata } from "next"
import { currentUser } from "@clerk/nextjs/server"
import { notFound } from "next/navigation"
import { CourseShell } from "@/components/courses/course-shell"
import { CertificateClaim } from "@/components/courses/certificate-claim"
import { PreviewNotice } from "@/components/courses/preview-notice"
import { requireCourseAccess } from "@/lib/courses/access"
import { getCourse } from "@/lib/courses/config"
import { getCourseMeta } from "@/lib/courses/content"
import { buildOutline } from "@/lib/courses/outline"
import { getCourseProgress } from "@/lib/courses/progress"
import { certificateProgress, currentAsOf } from "@/lib/courses/certificate-rules"
import { getUserCertificate } from "@/lib/courses/certificates"
import { finalizeExpired, getExamStanding, getRenewalOverview } from "@/lib/courses/exam"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return { title: `${getCourse(slug)?.title ?? "Course"}: your certificate`, robots: { index: false, follow: false } }
}

export default async function CourseCertificatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const course = getCourse(slug)
  if (!course?.certificate) notFound()
  const access = await requireCourseAccess(slug, `${course.homeRoute}/certificate`)
  if (access.preview) {
    const [meta, progress] = await Promise.all([getCourseMeta(slug), getCourseProgress(access.viewer.userId, slug)])
    if (!meta) notFound()
    return (
      <CourseShell title={course.title} homeRoute={course.homeRoute} outline={buildOutline(meta, progress)} view="certificate" hasTeam={false}>
        <PreviewNotice until={access.preview.expiresAt} locked="certificate" homeRoute={course.homeRoute} className="mx-auto max-w-3xl" />
      </CourseShell>
    )
  }
  // An attempt whose time ran out may pass, mark the certificate or make lessons unread, so it is marked first.
  if (course.finalExam) await finalizeExpired(access.viewer.userId, course)
  const [meta, progress, existing, user, standing] = await Promise.all([getCourseMeta(slug), getCourseProgress(access.viewer.userId, slug), getUserCertificate(access.viewer.userId, slug), currentUser(), course.finalExam ? getExamStanding(access.viewer.userId, course) : Promise.resolve(null)])
  if (!meta) notFound()
  const outline = buildOutline(meta, progress)
  const renewalInfo = existing ? await getRenewalOverview(access.viewer.userId, course) : null
  const rules = course.certificate.renewal
  const status = certificateProgress(meta, progress)
  const suggestedName = [user?.firstName, user?.lastName].filter(Boolean).join(" ")
  return (
    <CourseShell title={course.title} homeRoute={course.homeRoute} outline={outline} view="certificate" hasTeam={access.ownedLicences.some((l) => l.licenceType === "team")}>
      <CertificateClaim
        slug={slug}
        homeRoute={course.homeRoute}
        courseTitle={course.title}
        status={status}
        suggestedName={suggestedName}
        examPassed={standing?.passed ?? true}
        examOpensAt={standing?.cooldownUntil?.toISOString() ?? null}
        renewal={renewalInfo?.opens ? { attemptsLeft: renewalInfo.attemptsLeft, open: renewalInfo.open ? { expiresAt: renewalInfo.open.expiresAt, timed: renewalInfo.open.timed, timeUp: renewalInfo.open.timeUp } : null, opens: renewalInfo.opens, priceUsd: rules.priceUsd, attemptsPerPurchase: rules.attemptsPerPurchase, questions: rules.questions } : null}
        certificate={existing ? { code: existing.code, recipientName: existing.recipientName, issuedAt: existing.issuedAt.toISOString(), revokedAt: existing.revokedAt?.toISOString() ?? null, currentAsOf: currentAsOf(existing)?.toISOString() ?? null, summary: course.certificate.summary, skills: course.certificate.skills } : null}
      />
    </CourseShell>
  )
}
