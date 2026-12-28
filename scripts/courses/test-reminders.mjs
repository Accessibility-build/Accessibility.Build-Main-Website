// When course reminders are due. Pure rules, no database and no email.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "course-reminders-"))
try {
  const out = path.join(temp, "rules.mjs")
  await build({ entryPoints: ["lib/courses/reminder-rules.ts"], outfile: out, bundle: true, platform: "node", format: "esm" })
  const { dueRetakeNotice } = await import(pathToFileURL(out).href)
  const now = new Date("2028-10-01T07:00:00Z")
  const inDays = (n) => new Date(now.getTime() + n * 86400000)
  const wait = (days, extra = {}) => ({ round: 1, passedAt: null, cooldownUntil: inDays(days), history: [], ...extra })
  assert.equal(dueRetakeNotice(wait(1), now), null, "still waiting")
  assert.ok(dueRetakeNotice(wait(-0.5), now))
  assert.equal(dueRetakeNotice(wait(-20), now), null, "an old wait is left alone")
  assert.equal(dueRetakeNotice(wait(-1, { passedAt: now }), now), null)
  assert.equal(dueRetakeNotice(wait(-1, { history: [{ action: "notified", detail: dueRetakeNotice(wait(-1), now).key }] }), now), null)
  assert.ok(dueRetakeNotice(wait(-1, { round: 2, history: [{ action: "notified", detail: "retake after round 1" }] }), now))
  console.log("Course reminder checks passed.")
} finally { fs.rmSync(temp, { recursive: true, force: true }) }
