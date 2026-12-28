import type { SourceId } from "./sources"

// Image description (alt text) length limits, only where the platform itself states one in its
// help centre or developer documentation. Each was read on READ_ON in lib/social-post/sources.ts.
//
// Left out on purpose, as of 28 December 2026:
// - Facebook, Instagram and Threads: their help articles on editing alt text give no number.
// - LinkedIn's help article gives no number for the app. Its developer documentation gives one
//   for an API field, which is listed here and labelled as such.
// - Mastodon and Bluesky: neither states a limit in its help or developer documentation. Both
//   have one in their source code, which is not documentation, so neither is checked. The figures
//   are given in the notes below, labelled as coming from source code. Mastodon's is 1,500 at the
//   4.3.0, 4.4.0 and 4.5.0 tags and 10,000 at the 5.0.0 and 5.0.4 tags (MAX_DESCRIPTION_LENGTH in
//   app/models/media_attachment.rb), and each server reports its own limit through its instance
//   API. Bluesky's official app has MAX_ALT_TEXT = 2000 (src/lib/constants.ts, main branch).
// - TikTok: its support site could not be opened from where this was built.
//
// Do not add a platform from a blog post, a scheduling tool's documentation or memory.

export interface PlatformLimit {
  platform: string
  /** Where the limit applies, when it is not simply "posts made in the app". */
  scope?: string
  characters: number
  source: SourceId
  /** The words on the platform's page that give the number. */
  statedAs: string
}

export const PLATFORM_DESCRIPTION_LIMITS: PlatformLimit[] = [
  {
    platform: "X",
    characters: 1000,
    source: "xWrite",
    statedAs: "X has a character limit of 1,000.",
  },
  {
    platform: "Pinterest",
    characters: 500,
    source: "pinterest",
    statedAs: "Under Alt text, explain what people can see in the Pin (500 characters max)",
  },
  {
    platform: "LinkedIn",
    scope: "the altText field of LinkedIn's MultiImage API, which its documentation calls the alternate text of the thumbnail",
    characters: 4086,
    source: "linkedinApi",
    statedAs: "Maximum length is 4,086 characters, recommended length is less than 120 characters.",
  },
]

/** Platforms people ask about that have no limit here, and why. Shown on the page. */
export const PLATFORMS_WITHOUT_A_STATED_LIMIT: { platform: string; reason: string }[] = [
  { platform: "Facebook, Instagram and Threads", reason: "Their help articles on alt text do not give a number." },
  { platform: "LinkedIn (in the app)", reason: "Its help article on alt text does not give a number. The figure above is for a field of its API." },
  {
    platform: "Mastodon",
    reason:
      "Its documentation says each server reports its own limit and gives no fixed number. From the software's source code, not its documentation: 1,500 characters in version 4.5 and 10,000 in version 5.0.",
  },
  {
    platform: "Bluesky",
    reason: "We found no help or developer page that states one. From the official app's source code, not its documentation: 2,000 characters.",
  },
  { platform: "TikTok", reason: "We could not open its support pages to confirm one." },
]

/**
 * Length in Unicode code points. An emoji built from several joined characters counts as several,
 * so this can be higher than a person would count, and a platform may count differently again.
 */
export function countCharacters(text: string): number {
  return Array.from(text).length
}
