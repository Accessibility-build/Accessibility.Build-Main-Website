"use client"

import { useDeferredValue, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ProductCheckoutButton } from "@/components/products/product-checkout-button"
import { parseKitInput, type BrandKitInput } from "@/lib/brand-kit/input"
import { buildKit } from "@/lib/brand-kit/kit"
import { BRAND_KIT_DRAFT } from "@/lib/brand-kit/product"
import { parseColorInput } from "@/lib/color/parse-input"
import { draftOf, focusKitError, KitFields, type KitDraft, type KitError } from "./kit-fields"
import { KitPreview } from "./kit-preview"

/** An invented brand, so the page shows a real result before anything is typed. */
const EXAMPLE: BrandKitInput = {
  brand: "Harbor & Pine",
  colors: [{ name: "Pine", hex: "#0f5c4d" }, { name: "Marigold", hex: "#f2a516" }, { name: "Coral", hex: "#f0705a" }],
}
const EXAMPLE_KIT = buildKit(EXAMPLE)

/** Colors from a palette tool's link (after the #, which browsers never send to a server), or the ones typed before going to checkout. */
function startingDraft(): KitDraft | null {
  const fromLink = (new URLSearchParams(window.location.hash.slice(1)).get("colors") ?? "").split(",").map((c) => parseColorInput(c)).flatMap((c) => (c.ok ? [c.hex.toUpperCase()] : []))
  const unique = [...new Set(fromLink)].slice(0, 8)
  if (unique.length) return draftOf({ brand: "", colors: unique.map((hex) => ({ name: "", hex })) })
  try {
    const saved = parseKitInput(JSON.parse(window.sessionStorage.getItem(BRAND_KIT_DRAFT) ?? "null"))
    return saved.ok ? draftOf({ ...saved.input, colors: saved.input.colors.map((c) => ({ ...c, hex: c.hex.toUpperCase() })) }) : null
  } catch {
    return null
  }
}

export function KitMaker({ item, price, checkoutOn }: { item: string; price: string; checkoutOn: boolean }) {
  const [draft, setDraft] = useState<KitDraft>(() => draftOf(null))
  const [error, setError] = useState<KitError | null>(null)
  useEffect(() => {
    const start = startingDraft()
    if (start) setDraft(start)
  }, [])

  // The preview follows the colors that can be read, and ignores a row that is still being typed.
  const typed = useDeferredValue(draft)
  const kit = useMemo(() => {
    const seen = new Set<string>()
    const colors = typed.colors.filter((c) => {
      const p = parseColorInput(c.hex)
      return p.ok && p.alpha === 1 && !seen.has(p.hex) && Boolean(seen.add(p.hex))
    })
    // A name the guide cannot print is reported on Buy. Until then the colors are still worth showing.
    const named = parseKitInput({ brand: "Your brand", colors })
    const parsed = named.ok ? named : parseKitInput({ brand: "Your brand", colors: colors.map((c) => ({ hex: c.hex })) })
    return parsed.ok ? buildKit(parsed.input) : null
  }, [typed])

  function details() {
    const parsed = parseKitInput(draft)
    if (!parsed.ok) {
      setError(parsed)
      focusKitError("kit", parsed)
      return null
    }
    try {
      window.sessionStorage.setItem(BRAND_KIT_DRAFT, JSON.stringify(parsed.input))
      // Back from checkout must find these colors, not the ones a link brought.
      window.history.replaceState(window.history.state, "", window.location.pathname)
    } catch {
      // Private windows may refuse storage. The colors still go with the order.
    }
    return { brandKit: parsed.input }
  }

  return (
    <div id="buy" className="grid scroll-mt-24 gap-10 lg:grid-cols-2 lg:gap-16">
      <section aria-labelledby="kit-colors">
        <h2 id="kit-colors" className="mb-5 text-2xl font-bold text-slate-900 dark:text-white">Enter your colors</h2>
        <KitFields prefix="kit" draft={draft} error={error} onChange={(d) => { setDraft(d); setError(null) }} />
        <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
          <p className="text-slate-900 dark:text-white"><strong className="text-3xl font-bold">{price}</strong> one payment, for one brand</p>
          <div className="mt-4">
            {checkoutOn ? (
              <ProductCheckoutButton item={item} label="Buy the kit" ariaLabel={`Buy the kit, ${price}`} details={details} />
            ) : (
              <p className="text-slate-700 dark:text-slate-300">Card checkout is not open yet. <Link href="/contact" className="underline underline-offset-2">Contact us</Link> to buy the kit by invoice.</p>
            )}
          </div>
          <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
            Tax may be added at checkout. See the <Link href="/refund#brand-color-kit" className="underline underline-offset-2">refund policy</Link> and <Link href="/terms" className="underline underline-offset-2">terms</Link>.
          </p>
        </div>
      </section>
      <section aria-labelledby="kit-result" className="self-start lg:sticky lg:top-28">
        <h2 id="kit-result" className="mb-5 text-2xl font-bold text-slate-900 dark:text-white">What your color pairs can be used for</h2>
        {kit ? null : <p className="-mt-3 mb-5 text-slate-700 dark:text-slate-300">This is an example brand. Enter a color code to see yours.</p>}
        <KitPreview kit={kit ?? EXAMPLE_KIT} />
      </section>
    </div>
  )
}
