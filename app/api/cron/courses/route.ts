import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { sendCourseReminders } from "@/lib/courses/reminders"
import { sendExamRetakeEmail } from "@/lib/email/course-emails"

// Course reminders, called once a day by Vercel Cron (vercel.json) with CRON_SECRET as a bearer token.
// Without the secret nothing can start the job.
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 120

const digest = (value: string) => createHash("sha256").update(value).digest()

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ reminders: "off" })
  const given = request.headers.get("authorization") ?? ""
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const report = await sendCourseReminders({ retake: sendExamRetakeEmail })
  if (report.retake) console.log("[courses] reminders", JSON.stringify(report))
  return NextResponse.json(report)
}
