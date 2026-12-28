import { NextRequest, NextResponse } from "next/server"
import { getCourseAccess } from "@/lib/courses/access"
import { getCourse } from "@/lib/courses/config"
import { getCourseMeta } from "@/lib/courses/content"
import { getCourseProgress } from "@/lib/courses/progress"
import { certificateProgress, leftText, normalizeCertificateName } from "@/lib/courses/certificate-rules"
import { getUserCertificate, issueCertificate } from "@/lib/courses/certificates"
import { hasPassedExam } from "@/lib/courses/exam"
import { sendCertificateIssuedEmail } from "@/lib/email/course-emails"

export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "no-store" }

/** Claim a completion certificate. The server re-checks completion; the client's view is never trusted. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const course = getCourse(slug)
  if (!course?.certificate) return NextResponse.json({ error: "This course has no certificate" }, { status: 404, headers })
  const access = await getCourseAccess(slug)
  if (!access.viewer) return NextResponse.json({ error: "Sign in required" }, { status: 401, headers })
  if (!access.hasAccess) return NextResponse.json({ error: "No access to this course" }, { status: 403, headers })
  if (access.preview) return NextResponse.json({ error: "Certificates are for licence holders. They are not part of a guest preview." }, { status: 403, headers })
  const body = await req.json().catch(() => null)
  const name = normalizeCertificateName(body?.name)
  if (!name) return NextResponse.json({ error: "Enter your name as you want it to appear, using 2 to 80 characters and no symbols such as < > / or @." }, { status: 400, headers })
  const existing = await getUserCertificate(access.viewer.userId, slug)
  // One certificate per person and course. Passing the update exam marks it (finishAttempt in lib/courses/exam.ts), never this request.
  if (existing) return NextResponse.json({ code: existing.code, created: false }, { headers })
  const [meta, progress] = await Promise.all([getCourseMeta(slug), getCourseProgress(access.viewer.userId, slug)])
  if (!meta) return NextResponse.json({ error: "Course content is being updated. Try again shortly." }, { status: 503, headers })
  const status = certificateProgress(meta, progress)
  if (!status.eligible) return NextResponse.json({ error: `Finish the course first: ${leftText({ lessons: status.remainingLessons.length, activities: status.remainingActivities.length })}.`, status }, { status: 409, headers })
  if (course.finalExam && !(await hasPassedExam(access.viewer.userId, slug))) return NextResponse.json({ error: "Pass the final exam to claim your certificate." }, { status: 409, headers })
  const { certificate, created } = await issueCertificate({ userId: access.viewer.userId, slug, name, email: access.viewer.email, edition: meta.edition, source: "earned", by: access.viewer.email })
  if (created) void sendCertificateIssuedEmail({ to: certificate.recipientEmail, slug, name: certificate.recipientName, code: certificate.code })
  return NextResponse.json({ code: certificate.code, created }, { status: created ? 201 : 200, headers })
}
