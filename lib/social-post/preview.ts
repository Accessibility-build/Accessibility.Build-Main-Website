import { nameEmoji } from "./emoji"
import { isOneCase, type HashtagCheck } from "./hashtags"
import { findLookalikePhrases } from "./lookalikes"
import type { Token } from "./tokens"
import type { AnalysisData, PreviewSegment } from "./types"

// "Roughly how a screen reader reads this": the post with each emoji and named symbol replaced by
// its Unicode CLDR English short name, and look-alike letters shown as the ordinary letters they
// stand in for. Everything else is shown exactly as written.
//
// It follows the approach of the site's screen reader preview (lib/screen-reader): plain wording
// that imitates no product. Nothing is invented: a hashtag is not split into words and a row of
// symbols is not turned into a count, because no source says screen readers do either. Where the
// way something is read is known to vary, a short note says so. The page says above the preview
// that it is an approximation.

/** Typographic punctuation that is ordinary writing, left as written. */
const ORDINARY_PUNCTUATION = /[‘’“”‹›«»…¿¡·]/u
/** Symbols worth naming: other symbols and maths signs, plus the bullet, section and dagger marks. */
const NAMEABLE = /[\p{So}\p{Sm}•§¶†‡]/u
const DECORATION_RUN = /([^\p{L}\p{N}\p{M}\p{C}\s.!?])(?:[ \t]?\1){4,}/gu

interface Piece {
  start: number
  end: number
  segment: PreviewSegment
}

function textSegments(token: Token, text: string, data: AnalysisData, phrases: Piece[]): PreviewSegment[] {
  const pieces: Piece[] = phrases.filter((piece) => piece.start >= token.start && piece.end <= token.end)

  // Rows of one repeated symbol are shown as they are, with a note: how much is read is a setting.
  for (const match of token.text.matchAll(DECORATION_RUN)) {
    const start = token.start + (match.index ?? 0)
    const end = start + match[0].length
    if (pieces.some((piece) => start < piece.end && end > piece.start)) continue
    // One note a line is enough, and a frame of box-drawing characters gets none: the finding covers it.
    const first = !pieces.some((piece) => piece.segment.kind === "decoration")
    const drawing = /[\u2500-\u259F]/u.test(match[0])
    pieces.push({
      start,
      end,
      segment: {
        kind: "decoration",
        written: match[0],
        spoken: match[0],
        note: first && !drawing ? "how much of this is read depends on the listener's punctuation setting" : undefined,
      },
    })
  }

  // Single symbols that CLDR names.
  let index = token.start
  for (const char of token.text) {
    const start = index
    index += char.length
    if (char.codePointAt(0)! < 0x80 || ORDINARY_PUNCTUATION.test(char) || !NAMEABLE.test(char)) continue
    if (pieces.some((piece) => start < piece.end && index > piece.start)) continue
    const name = data.emojiNames[char]
    if (!name) continue
    pieces.push({ start, end: index, segment: { kind: "symbol", written: char, spoken: name } })
  }

  pieces.sort((a, b) => a.start - b.start)
  const segments: PreviewSegment[] = []
  let cursor = token.start
  for (const piece of pieces) {
    if (piece.start > cursor) {
      const plain = text.slice(cursor, piece.start)
      segments.push({ kind: "text", written: plain, spoken: plain })
    }
    segments.push(piece.segment)
    cursor = piece.end
  }
  if (cursor < token.end) {
    const plain = text.slice(cursor, token.end)
    segments.push({ kind: "text", written: plain, spoken: plain })
  }
  return segments
}

/** One array of segments per line of the post. */
export function buildPreview(text: string, tokens: Token[], data: AnalysisData, checks?: Map<string, HashtagCheck>): PreviewSegment[][] {
  const urlSpans = tokens.filter((token) => token.kind === "url")
  const phrases: Piece[] = findLookalikePhrases(text, data.lookalikes, urlSpans).map((phrase) => ({
    start: phrase.start,
    end: phrase.end,
    segment: {
      kind: "lookalike",
      written: phrase.written,
      spoken: phrase.plain,
      note: "written with look-alike symbols: may not be read as these letters",
    },
  }))

  const lines: PreviewSegment[][] = [[]]
  for (const token of tokens) {
    const line = lines[lines.length - 1]
    switch (token.kind) {
      case "newline":
        lines.push([])
        break
      case "emoji":
        line.push({ kind: "emoji", written: token.text, spoken: nameEmoji(token.text, data.emojiNames).name })
        break
      case "hashtag": {
        const verdict = checks?.get(token.text)?.verdict ?? "fine"
        line.push({
          kind: "hashtag",
          written: token.text,
          spoken: token.text,
          note: verdict !== "fine" && isOneCase(token.text) ? "written in one case: may be read as one run of letters" : undefined,
        })
        break
      }
      case "mention":
        line.push({ kind: "mention", written: token.text, spoken: token.text })
        break
      case "url":
        line.push({ kind: "url", written: token.text, spoken: token.text, note: "web address" })
        break
      default:
        line.push(...textSegments(token, text, data, phrases))
    }
  }
  return lines
}

/** The preview as plain text, for copying: names in square brackets, notes in round ones. */
export function previewText(lines: PreviewSegment[][]): string {
  return lines
    .map((line) =>
      line
        .map((segment) => {
          const spoken = segment.kind === "emoji" || segment.kind === "symbol" ? `[${segment.spoken}]` : segment.spoken
          return segment.note && segment.kind !== "url" ? `${spoken} (${segment.note})` : spoken
        })
        .join("")
        .replace(/[ \t]+/g, " ")
        .trim(),
    )
    .join("\n")
}
