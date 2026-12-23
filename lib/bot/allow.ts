import { BOT_INFO_URL, BOT_NAME } from "./identity"

/**
 * How the person who runs a site lets AccessibilityBuildBot in. One set of steps for /bot, the
 * monitoring dashboard and its emails. Client-safe. The Cloudflare names are from its own docs
 * (developers.cloudflare.com/waf/custom-rules/skip/options/, checked 23 December 2026).
 */

/** What is keeping us out: the site's robots.txt, or something in front of it that refuses bots. */
export type BlockKind = "robots" | "firewall"

/** The part of /bot with these steps, for sending to whoever runs the site. */
export const ALLOW_URL = `${BOT_INFO_URL}#allow`

export const ROBOTS_LINES = `User-agent: ${BOT_NAME}\nAllow: /`

export interface AllowStep {
  text: string
  /** Shown on its own, to be copied exactly. */
  copy?: { value: string; name: string }
}
export interface AllowGuide {
  title: string
  steps: AllowStep[]
}

const NAME = { value: BOT_NAME, name: "bot name" }

/** `pageUrl` puts the site's own robots.txt address in the first step. */
export function allowGuides(block: BlockKind, pageUrl?: string): AllowGuide[] {
  if (block === "robots") {
    const file = pageUrl ? new URL("/robots.txt", pageUrl).toString() : null
    return [
      {
        title: "In robots.txt",
        steps: [
          { text: file ? `Open the site's robots.txt file: ${file}` : "Open the robots.txt file at the root of your site." },
          { text: "Add these two lines. They let in our bot only. Your rules for other bots stay as they are.", copy: { value: ROBOTS_LINES, name: "robots.txt lines" } },
          { text: `If the file already names ${BOT_NAME}, delete the Disallow lines under that name.` },
        ],
      },
    ]
  }
  return [
    {
      title: "On Cloudflare",
      steps: [
        { text: "Open Security rules, choose Create rule, then Custom rules." },
        { text: "Match requests whose user agent contains this name:", copy: NAME },
        { text: "Choose the action Skip. Tick All remaining custom rules and All Super Bot Fight Mode rules, and put the rule first." },
        { text: "On the Free plan, no rule can skip Bot Fight Mode. If that is what stops us, it has to be turned off." },
      ],
    },
    {
      title: "On any other firewall, CDN or security plugin",
      steps: [
        { text: "Add a rule that allows requests whose user agent contains this name:", copy: NAME },
        { text: "Do not use IP addresses for this. Ours change." },
      ],
    },
  ]
}

/** Goes with the firewall steps. */
export const SIGNATURE_NOTE = "Anyone can copy a user agent. Every request we send is also signed (Web Bot Auth), so check the signature instead if your firewall can."

/** Titles of the pages that bot protection shows in place of the real one, often with status 200. */
export const BOT_WALL_TITLE = /just a moment|attention required|access denied|pardon our interruption|are you a robot|security check/i
