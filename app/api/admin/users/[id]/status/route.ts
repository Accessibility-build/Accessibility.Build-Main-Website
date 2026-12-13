import { NextRequest, NextResponse } from "next/server";
import { AdminAccessError, requireAdminApi } from "@/lib/admin-auth";
import { setUserActiveStatus } from "@/lib/admin-utils";

export const dynamic = "force-dynamic";

const REASON_MAX_LENGTH = 500;

/**
 * Turns an account on or off. Body: { isActive, reason? }.
 *
 * Setting the status the account already has changes nothing and answers with changed: false,
 * so a double click records one change. Every real change is written to the audit log with the
 * reason, when one is given.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi();

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "The request body must be JSON" }, { status: 400 });
    }

    const { isActive } = body;
    if (typeof isActive !== "boolean") {
      return NextResponse.json({ error: "isActive must be true or false" }, { status: 400 });
    }

    if (body.reason !== undefined && body.reason !== null && typeof body.reason !== "string") {
      return NextResponse.json({ error: "The reason must be text" }, { status: 400 });
    }
    const reason = typeof body.reason === "string" ? body.reason.trim().replace(/\s+/g, " ") : "";
    if (reason.length > REASON_MAX_LENGTH) {
      return NextResponse.json(
        { error: `The reason must be ${REASON_MAX_LENGTH} characters or fewer` },
        { status: 400 }
      );
    }

    const { id } = await params;
    const result = await setUserActiveStatus({ userId: id, isActive, adminId: admin.id, reason: reason || null });

    if (!result.ok) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const state = result.isActive ? "active" : "inactive";
    return NextResponse.json({
      success: true,
      changed: result.changed,
      isActive: result.isActive,
      message: result.changed
        ? `${result.email} is now ${state}.`
        : `${result.email} was already ${state}. Nothing was changed.`,
    });
  } catch (error) {
    console.error("Admin user status update error:", error);

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    return NextResponse.json({ error: "Failed to update the account status" }, { status: 500 });
  }
}
