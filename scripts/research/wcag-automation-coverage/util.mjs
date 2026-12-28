// Download, cache and check helpers for extract.mjs and verify.mjs.
//
// Nothing here writes inside the repository. Downloads go to a cache folder
// outside it (the system temp folder unless --cache names another), each npm
// package into its own empty folder, and a package is unpacked only after its
// sha512 matches the value pinned in sources.mjs.

import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { npmTarballUrl, rawUrl } from "./sources.mjs"

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..")

// A generic client name. No project or personal details go to outside services.
const USER_AGENT = "wcag-automation-coverage-extract/1.0"

export function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (!arg.startsWith("--")) continue
    const next = argv[i + 1]
    if (next === undefined || next.startsWith("--")) args[arg.slice(2)] = true
    else {
      args[arg.slice(2)] = next
      i += 1
    }
  }
  return args
}

export function cacheDir(args) {
  const dir = path.resolve(typeof args.cache === "string" ? args.cache : path.join(os.tmpdir(), "wcag-automation-coverage-cache"))
  if (dir === REPO_ROOT || dir.startsWith(`${REPO_ROOT}${path.sep}`)) {
    throw new Error(`The cache folder must be outside the repository: ${dir}`)
  }
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export const sha512Base64 = (buffer) => createHash("sha512").update(buffer).digest("base64")
export const sha256Hex = (buffer) => createHash("sha256").update(buffer).digest("hex")

async function fetchBuffer(url) {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" })
  if (!response.ok) {
    const error = new Error(`GET ${url} returned ${response.status}`)
    error.status = response.status
    throw error
  }
  return Buffer.from(await response.arrayBuffer())
}

/** Fetches a URL once and keeps it in the cache. `refresh` forces a new download. */
export async function cached(cache, name, url, { refresh = false } = {}) {
  const file = path.join(cache, name)
  if (!refresh && fs.existsSync(file)) return fs.readFileSync(file)
  const buffer = await fetchBuffer(url)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, buffer)
  return buffer
}

/** Downloads an npm package, checks it against the pinned integrity value and unpacks it. Returns the package folder. */
export async function npmPackage(cache, source) {
  const safe = `${source.package.replace(/[@/]/g, "_")}-${source.version}`
  const target = path.join(cache, "npm", safe)
  const packageDir = path.join(target, "package")
  const tarball = await cached(cache, path.join("npm", `${safe}.tgz`), npmTarballUrl(source))
  const integrity = `sha512-${sha512Base64(tarball)}`
  if (integrity !== source.integrity) {
    throw new Error(`${source.package}@${source.version}: integrity ${integrity} does not match the pinned ${source.integrity}`)
  }
  if (!fs.existsSync(path.join(packageDir, "package.json"))) {
    fs.rmSync(target, { recursive: true, force: true })
    fs.mkdirSync(target, { recursive: true })
    execFileSync("tar", ["-xzf", path.join(cache, "npm", `${safe}.tgz`), "-C", target])
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(packageDir, "package.json"), "utf8"))
  if (manifest.version !== source.version) throw new Error(`${source.package}: unpacked ${manifest.version}, expected ${source.version}`)
  return packageDir
}

/** A file from GitHub at a pinned commit, as text. With `optional`, a file that is not there gives null. */
export async function githubFile(cache, source, file, { optional = false } = {}) {
  const name = path.join("github", source.repo.replace("/", "_"), source.commit.slice(0, 12), file)
  try {
    return (await cached(cache, name, rawUrl(source, file))).toString("utf8")
  } catch (error) {
    if (optional && error.status === 404) return null
    throw error
  }
}

/** The readable text of an HTML page: tags, scripts and styles dropped, entities decoded, spaces collapsed. */
export function pageText(html) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®" }
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)))
    .replace(/&([a-z]+);/gi, (whole, name) => entities[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, " ")
    .trim()
}

/** Today's date, in the local time zone, as YYYY-MM-DD. */
export function isoDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

export function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, entry)
    if (fs.statSync(full).isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

/** "wcag1410" to "1.4.10". Level tags such as "wcag2aa" are not criteria and return null. */
export function criterionFromAxeTag(tag) {
  const match = tag.match(/^wcag(\d)(\d)(\d{1,2})$/)
  return match ? `${match[1]}.${match[2]}.${match[3]}` : null
}

export const isCriterion = (value) => /^\d\.\d\.\d{1,2}$/.test(value)

export const compareCriteria = (a, b) => {
  const pa = a.split(".").map(Number)
  const pb = b.split(".").map(Number)
  return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2]
}

export const uniqueSorted = (values) => Array.from(new Set(values)).sort(compareCriteria)

/**
 * Drops whole-line comments and block comments that start a line, so a declaration someone
 * commented out in a vendor's source is never read as if it were live. (Alfa 0.121.0 has two
 * commented-out criteria, in SIA-R47 and SIA-R95; verify.mjs caught them.)
 */
export const stripComments = (text) => text.replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*$/gm, "").replace(/^[ \t]*\/\/.*$/gm, "")

/**
 * Splits the text between two matching brackets, starting at `open`, and returns it without the
 * brackets. Quotes are respected so a bracket inside a string does not count.
 */
export function balanced(text, open, pair = "()") {
  const [left, right] = pair
  let depth = 0
  let quote = null
  for (let i = open; i < text.length; i += 1) {
    const char = text[i]
    if (quote) {
      if (char === "\\") i += 1
      else if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'" || char === "`") quote = char
    else if (char === left) depth += 1
    else if (char === right) {
      depth -= 1
      if (depth === 0) return { inner: text.slice(open + 1, i), end: i }
    }
  }
  throw new Error(`No matching ${right} found from offset ${open}`)
}

/**
 * Splits "a, f(b, c), 'd,e'" on the commas that are not inside brackets or quotes. Pass
 * `angle: true` for TypeScript type arguments, where < and > are brackets too.
 */
export function splitTopLevel(text, { angle = false } = {}) {
  const opening = angle ? "([{<" : "([{"
  const closing = angle ? ")]}>" : ")]}"
  const parts = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quote) {
      if (char === "\\") i += 1
      else if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'" || char === "`") quote = char
    else if (opening.includes(char)) depth += 1
    else if (closing.includes(char)) depth -= 1
    else if (char === "," && depth === 0) {
      parts.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  const last = text.slice(start).trim()
  if (last) parts.push(last)
  return parts
}
