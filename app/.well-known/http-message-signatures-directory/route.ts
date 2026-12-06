import { NextRequest, NextResponse } from "next/server"
import { DIRECTORY_CONTENT_TYPE, signedKeyDirectory } from "@/lib/bot/web-bot-auth"

/**
 * Web Bot Auth key directory for AccessibilityBuildBot (see lib/bot/web-bot-auth.ts and /bot).
 * Cloudflare and other verifiers fetch it from the Signature-Agent our requests carry. The response
 * is signed for the Host it was requested on, so it is built per request; the CDN may keep it for
 * an hour, well inside the signature's 24-hour validity.
 */
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const authority = request.headers.get("host") || request.nextUrl.host
  const directory = signedKeyDirectory(authority)
  if (!directory) {
    return NextResponse.json({ error: "Request signing is not configured." }, { status: 404, headers: { "Cache-Control": "no-store" } })
  }
  return new NextResponse(directory.body, {
    status: 200,
    headers: {
      "Content-Type": DIRECTORY_CONTENT_TYPE,
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      Vary: "Host",
      "Access-Control-Allow-Origin": "*",
      ...directory.headers,
    },
  })
}
