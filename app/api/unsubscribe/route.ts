import { NextRequest, NextResponse } from 'next/server'
import { recordUnsubscribe } from '@/lib/email/unsubscribe'
import { verifyUnsubscribeToken } from '@/lib/email/unsubscribe-token'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return response
}

/**
 * GET never unsubscribes anyone. Mail scanners and link previews follow GET
 * links, so opening this address only forwards to the page with the confirm
 * button.
 */
export async function GET(request: NextRequest) {
  const destination = request.nextUrl.clone()
  destination.pathname = '/unsubscribe'
  return noStore(NextResponse.redirect(destination, 303))
}

/**
 * One-click unsubscribe (RFC 8058). Every marketing email names this address
 * in its List-Unsubscribe header with List-Unsubscribe-Post, and the mail
 * provider POSTs here when the person presses its own unsubscribe button.
 * There are no cookies and no sign-in; the signed token in the query string
 * is the proof that the request came from an email sent to that address.
 */
export async function POST(request: NextRequest) {
  const check = verifyUnsubscribeToken(request.nextUrl.searchParams.get('token'))

  if (check.status === 'expired') {
    return noStore(NextResponse.json({ ok: false, error: 'This unsubscribe link has expired.' }, { status: 410 }))
  }

  if (check.status !== 'ok') {
    return noStore(NextResponse.json({ ok: false, error: 'This unsubscribe link is not valid.' }, { status: 400 }))
  }

  try {
    await recordUnsubscribe(check.email, 'one_click')
  } catch (error) {
    console.error('[email:unsubscribe] One-click unsubscribe failed', error instanceof Error ? error.message : String(error))
    // A 5xx tells the mail provider the request did not take, so it can try again.
    return noStore(NextResponse.json({ ok: false, error: 'Could not unsubscribe. Try again.' }, { status: 500 }))
  }

  return noStore(NextResponse.json({ ok: true }))
}
