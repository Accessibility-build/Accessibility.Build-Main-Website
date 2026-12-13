import { NextRequest, NextResponse } from "next/server"
import { and, count, desc, eq, ilike, isNotNull, isNull, or, sql } from "drizzle-orm"
import { AdminAccessError, requireAdminApi } from "@/lib/admin-auth"
import { logAdminAction } from "@/lib/admin-utils"
import { db } from "@/lib/db"
import { courseLicences, courseSeats, users } from "@/lib/db/schema"
import { grantCourseLicence } from "@/lib/courses/access"
import { COURSES, EMAIL_RE, getCourse, isCourseLicenceType, normalizeEmail } from "@/lib/courses/config"

export const dynamic = "force-dynamic"

const PAGE_DEFAULT = 50
const PAGE_MAX = 100
const REVOKE_REASON_MIN_LENGTH = 8
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function fail(e: unknown) {
  if (e instanceof AdminAccessError) return NextResponse.json({ error: e.message }, { status: e.statusCode })
  console.error("Admin courses error:", e)
  return NextResponse.json({ error: e instanceof Error ? e.message : "Server error" }, { status: 500 })
}

/** Makes typed text match literally in a LIKE pattern: % and _ are not wildcards. */
function likeLiteral(text: string) {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`)
}

/**
 * Licences, newest first, searched and paged on the server.
 *
 * Query: q (part of an email: the licence owner's, or anyone holding a seat on it), course (a
 * course slug), status (active or revoked), limit (1 to 100, default 50) and offset.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAdminApi()

    const { searchParams } = new URL(req.url)
    const limit = Number.parseInt(searchParams.get("limit") ?? String(PAGE_DEFAULT), 10)
    const offset = Number.parseInt(searchParams.get("offset") ?? "0", 10)
    if (!Number.isInteger(limit) || limit < 1 || limit > PAGE_MAX) {
      return NextResponse.json({ error: `limit must be between 1 and ${PAGE_MAX}` }, { status: 400 })
    }
    if (!Number.isInteger(offset) || offset < 0) {
      return NextResponse.json({ error: "offset must be 0 or greater" }, { status: 400 })
    }

    const q = (searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 200)
    const courseSlug = (searchParams.get("course") ?? "").trim()
    const status = searchParams.get("status")

    const conditions = []
    if (q) {
      const pattern = `%${likeLiteral(q)}%`
      conditions.push(
        or(
          ilike(courseLicences.ownerEmail, pattern),
          sql`exists (select 1 from ${courseSeats} where ${courseSeats.licenceId} = ${courseLicences.id} and ${courseSeats.email} ilike ${pattern})`
        )
      )
    }
    if (courseSlug && courseSlug !== "all") {
      if (!getCourse(courseSlug)) return NextResponse.json({ error: "Unknown course" }, { status: 400 })
      conditions.push(eq(courseLicences.courseSlug, courseSlug))
    }
    if (status === "active") conditions.push(isNull(courseLicences.revokedAt))
    if (status === "revoked") conditions.push(isNotNull(courseLicences.revokedAt))
    const where = conditions.length ? and(...conditions) : undefined

    // Built as a nested query on purpose. Written as raw SQL with column placeholders, Drizzle
    // drops the table names in a one-table query and the count compares course_seats.licence_id
    // with course_seats.id, which is never true: every licence then shows 0 seats used.
    const seatsUsed = db
      .select({ n: sql<number>`count(*)::int` })
      .from(courseSeats)
      .where(eq(courseSeats.licenceId, courseLicences.id))

    const [rows, totalRows] = await Promise.all([
      db
        .select({
          id: courseLicences.id,
          courseSlug: courseLicences.courseSlug,
          licenceType: courseLicences.licenceType,
          seats: courseLicences.seats,
          ownerEmail: courseLicences.ownerEmail,
          source: courseLicences.source,
          note: courseLicences.note,
          billingOrderId: courseLicences.billingOrderId,
          revokedAt: courseLicences.revokedAt,
          revokedReason: courseLicences.revokedReason,
          createdAt: courseLicences.createdAt,
          seatsUsed: sql<number>`(${seatsUsed})`,
        })
        .from(courseLicences)
        .where(where)
        .orderBy(desc(courseLicences.createdAt), desc(courseLicences.id))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(courseLicences).where(where),
    ])

    return NextResponse.json({
      licences: rows.map((row) => ({ ...row, seatsUsed: Number(row.seatsUsed) || 0 })),
      total: Number(totalRows[0]?.total ?? 0),
      limit,
      offset,
      courses: Object.values(COURSES).map((c) => ({ slug: c.slug, title: c.title })),
    })
  } catch (e) {
    return fail(e)
  }
}

/** Grant: { action: "grant", courseSlug, email, licenceType, seats?, note }. Revoke: { action: "revoke", licenceId, reason }. */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminApi()
    const body = await req.json().catch(() => ({}))
    if (body.action === "grant") {
      const course = getCourse(String(body.courseSlug || ""))
      const email = normalizeEmail(String(body.email || ""))
      if (!course) return NextResponse.json({ error: "Unknown course" }, { status: 400 })
      if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 })
      if (!isCourseLicenceType(body.licenceType)) return NextResponse.json({ error: "Choose individual or team" }, { status: 400 })
      const note = String(body.note || "").trim()
      if (!note) return NextResponse.json({ error: "Add a note (for example the invoice number)" }, { status: 400 })
      const seats = body.licenceType === "team" ? Math.max(2, Math.min(100, Number(body.seats) || course.licences.team.seats)) : 1

      // A second press of Grant, or the same sale entered twice, would hand out a second licence.
      const [existing] = await db
        .select({ id: courseLicences.id, createdAt: courseLicences.createdAt })
        .from(courseLicences)
        .where(
          and(
            eq(courseLicences.courseSlug, course.slug),
            eq(courseLicences.ownerEmail, email),
            eq(courseLicences.licenceType, body.licenceType),
            isNull(courseLicences.revokedAt)
          )
        )
        .limit(1)
      if (existing) {
        return NextResponse.json(
          {
            error: `${email} already has an active ${body.licenceType} licence for ${course.title}, created ${existing.createdAt.toISOString().slice(0, 10)}. Revoke that one first if this is a replacement.`,
          },
          { status: 409 }
        )
      }

      const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
      const adminId = admin.emailAddresses[0]?.emailAddress || admin.id
      const id = await grantCourseLicence({
        slug: course.slug,
        licenceType: body.licenceType,
        ownerUserId: user?.id ?? null,
        ownerEmail: email,
        source: "admin",
        grantedBy: String(adminId),
        note,
        seats,
      })
      await logAdminAction(admin.id, "course_licence_granted", {
        licenceId: id,
        courseSlug: course.slug,
        licenceType: body.licenceType,
        seats,
        ownerEmail: email,
        ...(user ? { targetUserId: user.id } : {}),
        note,
      })
      return NextResponse.json({ ok: true, licenceId: id, matchedUser: Boolean(user) })
    }
    if (body.action === "revoke") {
      const reason = String(body.reason || "").trim()
      if (reason.length < REVOKE_REASON_MIN_LENGTH) {
        return NextResponse.json({ error: `Give a reason of at least ${REVOKE_REASON_MIN_LENGTH} characters` }, { status: 400 })
      }
      const licenceId = String(body.licenceId || "")
      if (!UUID_RE.test(licenceId)) return NextResponse.json({ error: "Unknown licence" }, { status: 400 })

      // Only a licence that is still active is revoked, so a second request changes nothing and
      // the first reason and date stay on record.
      const [revoked] = await db
        .update(courseLicences)
        .set({ revokedAt: new Date(), revokedReason: reason, updatedAt: new Date() })
        .where(and(eq(courseLicences.id, licenceId), isNull(courseLicences.revokedAt)))
        .returning({
          id: courseLicences.id,
          courseSlug: courseLicences.courseSlug,
          licenceType: courseLicences.licenceType,
          seats: courseLicences.seats,
          ownerEmail: courseLicences.ownerEmail,
          ownerUserId: courseLicences.ownerUserId,
        })

      if (!revoked) {
        const [found] = await db
          .select({ revokedAt: courseLicences.revokedAt })
          .from(courseLicences)
          .where(eq(courseLicences.id, licenceId))
          .limit(1)
        return found
          ? NextResponse.json({ error: "This licence was already revoked. Nothing was changed." }, { status: 409 })
          : NextResponse.json({ error: "Licence not found" }, { status: 404 })
      }

      await logAdminAction(admin.id, "course_licence_revoked", {
        licenceId: revoked.id,
        courseSlug: revoked.courseSlug,
        licenceType: revoked.licenceType,
        seats: revoked.seats,
        ownerEmail: revoked.ownerEmail,
        ...(revoked.ownerUserId ? { targetUserId: revoked.ownerUserId } : {}),
        reason,
      })
      return NextResponse.json({ ok: true, ownerEmail: revoked.ownerEmail, courseSlug: revoked.courseSlug })
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  } catch (e) {
    return fail(e)
  }
}
