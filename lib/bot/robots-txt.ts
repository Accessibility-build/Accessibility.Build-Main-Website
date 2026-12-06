/**
 * robots.txt parsing and matching per RFC 9309: groups start at user-agent lines, a crawler obeys
 * every group naming its product token (case-insensitive) and falls back to "*" only when none
 * does, the longest matching rule wins, allow wins a tie, "*" matches any run of characters and a
 * trailing "$" anchors the end. Crawl-delay is not in the RFC but is widely used, and Cloudflare
 * names ignoring it as a breach of its verified bot policy, so it is read too.
 *
 * Pure functions, no I/O: lib/bot/fetch.ts fetches and caches the file.
 */

export interface RobotsRule {
  allow: boolean
  path: string
}

export interface RobotsGroup {
  agents: string[]
  rules: RobotsRule[]
  crawlDelay: number | null
}

export interface RobotsPolicy {
  rules: RobotsRule[]
  crawlDelay: number | null
  /** Which group applied: our own token, the "*" group, or none (everything allowed). */
  source: "named" | "wildcard" | "none"
}

export function parseRobotsTxt(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = []
  let current: RobotsGroup | null = null
  let collectingAgents = false

  for (const rawLine of text.replace(/^﻿/, "").split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim()
    const colon = line.indexOf(":")
    if (colon <= 0) continue
    const field = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()

    if (field === "user-agent") {
      if (!collectingAgents || !current) {
        current = { agents: [], rules: [], crawlDelay: null }
        groups.push(current)
        collectingAgents = true
      }
      if (value) current.agents.push(value.toLowerCase())
      continue
    }
    if (!current) continue // rules before any user-agent line belong to no group
    collectingAgents = false
    if (field === "allow" || field === "disallow") {
      // An empty Disallow allows everything; an empty Allow says nothing.
      if (value) current.rules.push({ allow: field === "allow", path: value })
    } else if (field === "crawl-delay") {
      const seconds = Number(value)
      if (Number.isFinite(seconds) && seconds >= 0) current.crawlDelay = seconds
    }
  }
  return groups
}

/** The product token of a user-agent line: "AccessibilityBuildBot/1.0" and "accessibilitybuildbot" both name us. */
function agentMatches(agent: string, token: string): boolean {
  return agent.split("/")[0].trim() === token.toLowerCase()
}

/**
 * The rules this crawler must follow. With `wildcard: false` only groups naming our token apply,
 * which is how we treat a page a person explicitly asked us to check (as Google's user-triggered
 * fetchers do); pages we discover ourselves use `wildcard: true`.
 */
export function policyFor(groups: RobotsGroup[], token: string, { wildcard }: { wildcard: boolean }): RobotsPolicy {
  const merge = (matching: RobotsGroup[], source: RobotsPolicy["source"]): RobotsPolicy => {
    const delays = matching.map((group) => group.crawlDelay).filter((delay): delay is number => delay !== null)
    return { rules: matching.flatMap((group) => group.rules), crawlDelay: delays.length ? Math.max(...delays) : null, source }
  }
  const named = groups.filter((group) => group.agents.some((agent) => agentMatches(agent, token)))
  if (named.length > 0) return merge(named, "named")
  if (wildcard) {
    const star = groups.filter((group) => group.agents.includes("*"))
    if (star.length > 0) return merge(star, "wildcard")
  }
  return { rules: [], crawlDelay: null, source: "none" }
}

function decodeSafely(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function patternMatches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$")
  const body = anchored ? pattern.slice(0, -1) : pattern
  const regex = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*")
  return new RegExp(`^${regex}${anchored ? "$" : ""}`).test(path)
}

/** Whether `url` may be fetched under `policy`. /robots.txt itself is always allowed. */
export function isAllowedByPolicy(policy: RobotsPolicy, url: URL): boolean {
  if (url.pathname === "/robots.txt") return true
  const path = decodeSafely(url.pathname + url.search)
  let best: RobotsRule | null = null
  for (const rule of policy.rules) {
    if (!patternMatches(decodeSafely(rule.path), path)) continue
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow && !best.allow)) best = rule
  }
  return best ? best.allow : true
}
