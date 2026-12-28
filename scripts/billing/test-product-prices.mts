/**
 * Prices the site promises. No database, no network, no payments.
 * Run: npx tsx --tsconfig tsconfig.json scripts/billing/test-product-prices.mts
 */
import assert from "node:assert/strict"
import { getSellable } from "../../lib/billing/sellables"
import { earlyPriceNote, lowestPrice, productJsonLd, products, sellableKeyFor, type Product } from "../../lib/products"

// A release price is a promise about a course that is not released yet. Releasing a course without raising its price,
// or forgetting to remove the old promise, fails here.
for (const p of Object.values(products) as Product[]) {
  for (const l of p.licences) {
    assert.equal(getSellable(sellableKeyFor(p, l.id))?.priceUsdCents, l.price * 100, `${p.name}, ${l.name}: checkout charges the price on the page`)
    if (l.releasePrice === undefined) {
      assert.equal(earlyPriceNote(p, l), null)
      continue
    }
    assert.equal(p.inDevelopment, true, `${p.name} is released, so its price must be ${l.releasePrice} and releasePrice must go`)
    assert.ok(l.releasePrice > l.price, `${p.name}, ${l.name}: an early price is the lower one`)
    assert.equal(earlyPriceNote(p, l), `Early price. It goes up to $${l.releasePrice} when the course is released.`)
    assert.equal(earlyPriceNote({ ...p, inDevelopment: false }, l), null, "nothing calls a released course's price early")
  }
}

// The owner's prices for Accessible Design for Designers, 29 December 2026.
const design: Product = products.accessibleDesignCourse
assert.deepEqual(design.licences.map((l) => [l.id, l.price, l.releasePrice]), [["individual", 79, 149], ["team", 399, 749]])
assert.equal(lowestPrice(design), 79)
assert.deepEqual(productJsonLd(design, "x").offers.map((o) => o.price), [79, 399], "search engines get the price charged today")
console.log("Product price checks passed.")
