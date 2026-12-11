import { NextRequest, NextResponse } from "next/server"
import { getProfile, saveProfile } from "@/lib/invoices/store"
import { adminEmail, fail, noStore } from "../_shared"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await adminEmail()
    return NextResponse.json({ profile: await getProfile() }, { headers: noStore })
  } catch (e) {
    return fail(e)
  }
}

export async function PUT(req: NextRequest) {
  try {
    await adminEmail()
    return NextResponse.json({ profile: await saveProfile(await req.json().catch(() => ({}))) }, { headers: noStore })
  } catch (e) {
    return fail(e)
  }
}
