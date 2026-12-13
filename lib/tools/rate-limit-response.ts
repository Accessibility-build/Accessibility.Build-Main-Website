import { NextResponse } from "next/server"

/**
 * The shared limiters (lib/rate-limit.ts) answer 429 as `{ error: "Rate limit exceeded", message }`.
 * The older tool pages show `error`, so this puts the sentence there: the visitor reads how many
 * runs they have made and that waiting fixes it, instead of a bare label.
 */
export async function readableLimitResponse(limited: NextResponse): Promise<NextResponse> {
  const body = (await limited
    .clone()
    .json()
    .catch(() => null)) as { message?: unknown; retryAfter?: unknown } | null
  const message =
    typeof body?.message === "string" && body.message ? body.message : "Too many requests. Please wait a while and try again."
  const headers: Record<string, string> = { "Cache-Control": "no-store" }
  for (const name of ["Retry-After", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"]) {
    const value = limited.headers.get(name)
    if (value) headers[name] = value
  }
  return NextResponse.json(
    { error: message, retryAfter: typeof body?.retryAfter === "number" ? body.retryAfter : null },
    { status: limited.status, headers },
  )
}
