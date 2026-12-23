import { NextRequest, NextResponse } from "next/server"
import { getCourse } from "@/lib/courses/config"
import { previewCookieName, readPreviewToken } from "@/lib/courses/preview-pass"

export const dynamic = "force-dynamic"

/**
 * A guest preview link. A valid link stores the pass in a cookie and opens the course, where a
 * visitor who is not signed in is asked to sign in or create a free account first. An expired,
 * revoked or altered link goes to the sales page, which says the preview has ended.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params
  const course = getCourse(slug)
  if (!course) return new NextResponse("Not found", { status: 404 })
  const pass = readPreviewToken(slug, token)
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
  if (!pass) {
    const res = NextResponse.redirect(new URL(`${course.salesRoute}?access=preview-ended#buy`, req.url), { status: 303, headers })
    res.cookies.delete(previewCookieName(slug))
    return res
  }
  console.info(`course preview opened: ${slug} guest=${pass.guest}`)
  const res = NextResponse.redirect(new URL(course.homeRoute, req.url), { status: 303, headers })
  res.cookies.set(previewCookieName(slug), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(0, Math.floor((pass.expiresAt.getTime() - Date.now()) / 1000)),
  })
  return res
}
