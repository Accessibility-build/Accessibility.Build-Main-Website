/**
 * Caps on the conversation a visitor's browser sends back to the assistant. The widget only lets a
 * visitor type a question of `maxUserChars`, so a longer earlier turn can only come from a forged
 * request; it is cut down rather than paid for.
 */

export interface HistoryTurn {
  role: "user" | "assistant"
  content: string
}

export interface HistoryCaps {
  /** Longest visitor turn kept. */
  maxUserChars: number
  /** Longest assistant turn kept. */
  maxAssistantChars: number
  /** Most characters sent to the model across all turns. */
  maxTotalChars: number
}

/**
 * Trims each turn to its cap, then drops the oldest turns until the total fits. The last turn (the
 * question being asked) is always kept.
 */
export function capHistory<Turn extends HistoryTurn>(history: Turn[], caps: HistoryCaps): Turn[] {
  const trimmed = history.map((turn) => {
    const max = turn.role === "user" ? caps.maxUserChars : caps.maxAssistantChars
    return turn.content.length > max ? { ...turn, content: turn.content.slice(0, max) } : turn
  })
  let total = trimmed.reduce((sum, turn) => sum + turn.content.length, 0)
  let start = 0
  while (total > caps.maxTotalChars && start < trimmed.length - 1) {
    total -= trimmed[start].content.length
    start += 1
  }
  return start === 0 ? trimmed : trimmed.slice(start)
}
