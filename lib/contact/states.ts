// Shared by the server queries and the client screens, so no database imports here.

export type ContactState = "needs-reply" | "answered" | "client" | "closed"

export const CONTACT_STATE_LABELS: Record<ContactState, string> = {
  "needs-reply": "Needs a reply",
  answered: "Answered",
  client: "Client",
  closed: "Not interested",
}
