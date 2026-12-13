import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { getAllTrialStatus, type TrialStatusEntry } from "@/lib/trial-usage";

/**
 * Free-use status for visitors who are not signed in. The response is TrialStatusEntry[] (see
 * lib/trial-usage.ts), with resetTime serialized as an ISO string; hooks/use-trial-status.ts and
 * components/trial-status-banner.tsx both read this shape.
 */
export async function GET() {
  try {
    // Check if user is authenticated
    const user = await currentUser();

    // Only provide trial status for non-authenticated users
    if (user) {
      return NextResponse.json<TrialStatusEntry[]>([]);
    }

    // Get trial status for all tools
    const trialStatus = await getAllTrialStatus();

    return NextResponse.json<TrialStatusEntry[]>(trialStatus);
  } catch (error) {
    console.error("Error fetching trial status:", error);
    return NextResponse.json(
      { error: "Failed to fetch trial status" },
      { status: 500 }
    );
  }
}
