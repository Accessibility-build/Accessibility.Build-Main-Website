import { stripPresentationSelector } from "./tokens"

// Names an emoji with its Unicode CLDR English short name: the name CLDR publishes "such as one
// that can be used for text-to-speech". Screen readers and voices can use their own wording, so
// the name is a guide to what is likely to be read, not a transcript.

export interface EmojiName {
  name: string
  /** False when CLDR has no name for the whole sequence and this one was built from its parts. */
  fromCldr: boolean
}

const MODIFIER = /\p{Emoji_Modifier}/gu

export function nameEmoji(sequence: string, names: Record<string, string>): EmojiName {
  const key = stripPresentationSelector(sequence)
  const direct = names[key]
  if (direct) return { name: direct, fromCldr: true }

  // A sequence newer than the data, or one a platform made up: name what its parts say.
  const parts = key.split("\u200D").filter(Boolean)
  const partNames: string[] = []
  for (const part of parts) {
    const whole = names[part]
    if (whole) {
      partNames.push(whole)
      continue
    }
    const base = part.replace(MODIFIER, "")
    const baseName = names[base]
    if (!baseName) continue
    const tones = (part.match(MODIFIER) ?? []).map((tone) => names[tone]).filter(Boolean)
    partNames.push(tones.length ? `${baseName}: ${tones.join(", ")}` : baseName)
  }
  if (partNames.length > 0) return { name: partNames.join(", "), fromCldr: false }
  return { name: "emoji with no name in our data", fromCldr: false }
}

/** The same emoji whatever presentation selector it was typed with. */
export function emojiKey(sequence: string): string {
  return stripPresentationSelector(sequence)
}
