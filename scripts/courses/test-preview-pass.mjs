// Guest preview passes: the link script and the server agree, and bad, expired, foreign or revoked passes fail. No database.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"
import { mintPreviewToken } from "./preview-link.mjs"

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "course-preview-"))
try {
  const stub = path.join(temp, "server-only.js"); fs.writeFileSync(stub, "export {}")
  const out = path.join(temp, "pass.mjs")
  await build({ entryPoints: ["lib/courses/preview-pass.ts"], outfile: out, bundle: true, platform: "node", format: "esm", alias: { "server-only": stub } })
  const pass = await import(pathToFileURL(out).href)
  const secret = "test-secret-not-real"
  process.env.COURSE_PREVIEW_SECRET = secret
  delete process.env.COURSE_PREVIEW_REVOKED
  const day = 86_400_000
  const in30 = new Date(Date.now() + 30 * day)

  const token = mintPreviewToken(secret, "accessible-design", "guest-one", in30)
  assert.equal(token, pass.createPreviewToken("accessible-design", "guest-one", in30), "the script and the server sign the same way")
  const read = pass.readPreviewToken("accessible-design", token)
  assert.equal(read?.guest, "guest-one")
  assert.equal(read?.expiresAt.getTime(), Math.floor(in30.getTime() / 1000) * 1000)

  assert.equal(pass.readPreviewToken("was-crash-course", token), null, "a pass is bound to its course")
  assert.equal(pass.readPreviewToken("accessible-design", token.replace(/.$/, (c) => (c === "A" ? "B" : "A"))), null, "a tampered signature fails")
  const [g, exp, mac] = token.split(".")
  assert.equal(pass.readPreviewToken("accessible-design", `${g}.${Number(exp) + 86_400}.${mac}`), null, "a lengthened expiry fails")
  assert.equal(pass.readPreviewToken("accessible-design", `guest-two.${exp}.${mac}`), null, "a pass cannot be moved to another guest")
  assert.equal(pass.readPreviewToken("accessible-design", mintPreviewToken(secret, "accessible-design", "x1", new Date(Date.now() - 1000))), null, "an expired pass fails")
  assert.equal(pass.readPreviewToken("accessible-design", mintPreviewToken(secret, "accessible-design", "x1", new Date(Date.now() + 200 * day))), null, "a pass longer than the maximum fails")
  assert.equal(pass.readPreviewToken("accessible-design", mintPreviewToken("another-secret", "accessible-design", "x1", in30)), null, "a pass signed with another secret fails")
  for (const junk of [null, undefined, "", "a.b", "a.b.c.d", "GUEST.1.x", "x".repeat(300)]) assert.equal(pass.readPreviewToken("accessible-design", junk), null, `junk token ${String(junk).slice(0, 12)}`)
  assert.throws(() => mintPreviewToken(secret, "accessible-design", "Bad Key", in30), "guest keys are checked")

  process.env.COURSE_PREVIEW_REVOKED = "someone-else, guest-one"
  assert.equal(pass.readPreviewToken("accessible-design", token), null, "a revoked guest fails")
  delete process.env.COURSE_PREVIEW_SECRET
  process.env.COURSE_PREVIEW_REVOKED = ""
  assert.equal(pass.readPreviewToken("accessible-design", token), null, "no secret configured: every pass fails closed")
  assert.equal(pass.previewCookieName("accessible-design"), "course_preview_accessible-design")
  console.log("preview pass tests passed")
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
