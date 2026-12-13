import {
  ASSISTANT_EVENTS_ENDPOINT,
  ASSISTANT_LIMITS,
  type AssistantSource,
  type LeadOffer,
  type LeadState,
} from "@/lib/assistant/config"

// What the launcher (curb-launcher.tsx, on every page) and the panel (curb-assistant.tsx, loaded
// on first open) both need: the stored conversation and the event beacon. Kept small on purpose,
// because everything here ships with the launcher.

export interface ChatMessage {
  id: string
  /** Id of the analytics row the server wrote for this answer, used for feedback. */
  serverId?: string
  role: "user" | "assistant"
  content: string
  /** BCP 47 language of the text, from the reply's language marker (WCAG 3.1.2). */
  lang?: string
  sources?: AssistantSource[]
  /** Added by the widget itself rather than the model; never sent back as history. */
  local?: boolean
  /** The contact form shown under this message, and what became of it. */
  lead?: {
    offer: LeadOffer | null
    source: "ai_offer" | "manual"
    status: "open" | "sent" | "dismissed"
    sentTo?: { name: string; email: string }
  }
  error?: boolean
  stopped?: boolean
  feedback?: "helpful" | "unhelpful"
}

/**
 * What the polite status region says. The body carries its own language so a reply in French
 * is read with French pronunciation.
 */
export interface Announcement {
  prefix?: string
  body: string
  lang?: string
}

const STORAGE_KEY = "curb-assistant:conversation"

export function newId() {
  return Math.random().toString(36).slice(2, 10)
}

export function newConversationId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${newId()}${newId()}`
}

export interface AssistantEvent {
  type:
    | "opened"
    | "suggestion_clicked"
    | "source_clicked"
    | "answer_link_clicked"
    | "new_chat"
    | "lead_form_shown"
    | "lead_form_opened"
    | "lead_dismissed"
  conversationId?: string
  messageId?: string
  path?: string
  detail?: string
}

/** Reports a widget interaction for /admin/assistant. A beacon survives the page navigating away. */
export function track(event: AssistantEvent) {
  const body = JSON.stringify(event)
  try {
    if (navigator.sendBeacon?.(ASSISTANT_EVENTS_ENDPOINT, body)) return
  } catch {
    // Fall through to fetch.
  }
  void fetch(ASSISTANT_EVENTS_ENDPOINT, { method: "POST", body, keepalive: true }).catch(() => undefined)
}

export interface StoredChat {
  conversationId: string
  messages: ChatMessage[]
  leadState: LeadState
}

export function readStored(): StoredChat {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<StoredChat>) : null
    if (parsed && typeof parsed.conversationId === "string" && Array.isArray(parsed.messages)) {
      return {
        conversationId: parsed.conversationId,
        messages: parsed.messages.filter((m) => m && typeof m.content === "string"),
        leadState: parsed.leadState ?? "none",
      }
    }
  } catch {
    // Unreadable or blocked storage starts a fresh chat.
  }
  return { conversationId: newConversationId(), messages: [], leadState: "none" }
}

export function writeStored(chat: StoredChat) {
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...chat, messages: chat.messages.slice(-ASSISTANT_LIMITS.maxStoredMessages) }),
    )
  } catch {
    // Storage can be blocked (private windows, strict settings). The chat still works.
  }
}
