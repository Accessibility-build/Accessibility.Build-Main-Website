import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { runMonitoringJob } from "@/lib/monitoring/job"

// Page monitoring, called by Vercel Cron every 15 minutes (vercel.json). Vercel sends CRON_SECRET
// as a bearer token. Without the secret set, monitoring is off and nothing can start the job.
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 300

const digest = (value: string) => createHash("sha256").update(value).digest()

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ monitoring: "off" })
  const given = request.headers.get("authorization") ?? ""
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  // Stops short of the platform's limit, so a page is never cut off halfway.
  const report = await runMonitoringJob(Date.now() + (maxDuration - 20) * 1000)
  if (report.handled > 0) console.log("[monitoring]", JSON.stringify(report))
  return NextResponse.json(report)
}
