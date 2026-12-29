import "server-only"
import { eq, inArray, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { billingOrders } from "@/lib/db/schema"
import type { CourseViewer } from "@/lib/courses/access"
import { getDownloadEntitlements } from "@/lib/downloads/access"
import { parseKitInput, type BrandKitInput } from "./input"
import { BRAND_KIT_SLUG } from "./product"

export interface OwnedKit {
  id: string
  /** The colors are kept in this order's metadata. Null for a kit given by hand, whose colors are not kept. */
  orderId: string | null
  input: BrandKitInput | null
  boughtAt: Date
}

/** The kits this person bought, oldest first, with the colors saved for each. */
export async function listOwnedKits(viewer: CourseViewer): Promise<OwnedKit[]> {
  const kits = (await getDownloadEntitlements(viewer)).filter((e) => e.productSlug === BRAND_KIT_SLUG)
  const orderIds = kits.flatMap((k) => (k.orderId ? [k.orderId] : []))
  const saved = orderIds.length
    ? await db.select({ id: billingOrders.id, colors: sql<unknown>`${billingOrders.metadata}->'brandKit'` }).from(billingOrders).where(inArray(billingOrders.id, orderIds))
    : []
  return kits
    .map((k) => {
      const parsed = parseKitInput(saved.find((s) => s.id === k.orderId)?.colors)
      return { id: k.id, orderId: k.orderId, input: parsed.ok ? parsed.input : null, boughtAt: k.createdAt }
    })
    .sort((a, b) => a.boughtAt.getTime() - b.boughtAt.getTime())
}

/** Changes one key of the order's metadata in the database itself, so it cannot undo a refund or receipt written meanwhile. */
export async function saveKitInput(orderId: string, input: BrandKitInput) {
  await db
    .update(billingOrders)
    .set({ metadata: sql`jsonb_set(coalesce(${billingOrders.metadata}, '{}'::jsonb), '{brandKit}', ${JSON.stringify(input)}::text::jsonb)` })
    .where(eq(billingOrders.id, orderId))
}
