import { NextRequest, NextResponse } from "next/server";
import { AdminAccessError, requireAdminApi } from "@/lib/admin-auth";
import { adjustUserCredits, getUserCreditLedger } from "@/lib/admin-utils";
import {
  checkCreditAmount,
  checkCreditReason,
  normalizeAdminIdempotencyKey,
} from "@/app/api/admin/credits/rules";

export const dynamic = "force-dynamic";

const LEDGER_PAGE_DEFAULT = 20;
const LEDGER_PAGE_MAX = 100;

function accessError(error: unknown) {
  return error instanceof AdminAccessError
    ? NextResponse.json({ error: error.message }, { status: error.statusCode })
    : null;
}

/**
 * One page of the account's credit ledger, newest first.
 * Query: limit (1 to 100, default 20) and offset.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminApi();

    const { searchParams } = new URL(request.url);
    const limit = Number.parseInt(searchParams.get("limit") ?? String(LEDGER_PAGE_DEFAULT), 10);
    const offset = Number.parseInt(searchParams.get("offset") ?? "0", 10);

    if (!Number.isInteger(limit) || limit < 1 || limit > LEDGER_PAGE_MAX) {
      return NextResponse.json({ error: `limit must be between 1 and ${LEDGER_PAGE_MAX}` }, { status: 400 });
    }
    if (!Number.isInteger(offset) || offset < 0) {
      return NextResponse.json({ error: "offset must be 0 or greater" }, { status: 400 });
    }

    const { id } = await params;
    const ledger = await getUserCreditLedger(id, { limit, offset });

    if (!ledger.user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      user: ledger.user,
      entries: ledger.entries,
      total: ledger.total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Admin credit ledger error:", error);
    return accessError(error) ?? NextResponse.json({ error: "Failed to load the credit ledger" }, { status: 500 });
  }
}

/**
 * Grants credits to one account (a positive amount) or removes them (a negative amount).
 *
 * Body: { amount, reason, idempotencyKey }. The key can also arrive as the x-idempotency-key
 * header. The browser makes it once per submission, so a double click or a retry after a lost
 * response changes the balance once. A removal that would take the balance below zero is refused.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
  ) {
  try {
    const admin = await requireAdminApi();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "The request body must be JSON" }, { status: 400 });
    }

    const amount = checkCreditAmount((body as Record<string, unknown>).amount, { allowRemoval: true });
    if (!amount.ok) {
      return NextResponse.json({ error: amount.error }, { status: 400 });
    }

    const reason = checkCreditReason((body as Record<string, unknown>).reason);
    if (!reason.ok) {
      return NextResponse.json({ error: reason.error }, { status: 400 });
    }

    const idempotencyKey = normalizeAdminIdempotencyKey(
      (body as Record<string, unknown>).idempotencyKey ?? request.headers.get("x-idempotency-key")
    );
    if (!idempotencyKey) {
      return NextResponse.json(
        { error: "An idempotency key is required, so that a repeated request cannot change the balance twice" },
        { status: 400 }
      );
    }

    const { id } = await params;
    const result = await adjustUserCredits({
      userId: id,
      amount: amount.amount,
      adminId: admin.id,
      reason: reason.reason,
      idempotencyKey,
    });

    if (!result.ok) {
      if (result.reason === "user_not_found") {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      if (result.reason === "would_go_negative") {
        return NextResponse.json(
          {
            error: `This account has ${result.balance.toLocaleString("en-US")} credits, so ${Math.abs(amount.amount).toLocaleString("en-US")} cannot be removed. A balance cannot go below zero.`,
            code: "would_go_negative",
            balance: result.balance,
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          error: `This submission has already been applied with a different amount (${result.recordedAmount.toLocaleString("en-US")} credits). Check the ledger before trying again.`,
          code: "idempotency_conflict",
        },
        { status: 409 }
      );
    }

    const moved = Math.abs(result.amount).toLocaleString("en-US");
    return NextResponse.json({
      success: true,
      replayed: result.replayed,
      message: result.replayed
        ? `Already applied: this request had gone through the first time and left the balance at ${result.balanceAfter.toLocaleString("en-US")} credits. Nothing was changed again.`
        : `${moved} credits ${result.amount > 0 ? "granted" : "removed"}. The balance is now ${result.balanceAfter.toLocaleString("en-US")} credits.`,
      amount: result.amount,
      balanceBefore: result.balanceBefore,
      balanceAfter: result.balanceAfter,
      reason: reason.reason,
    });
  } catch (error) {
    console.error("Admin credit adjustment error:", error);
    return accessError(error) ?? NextResponse.json({ error: "Failed to change the credit balance" }, { status: 500 });
  }
}
