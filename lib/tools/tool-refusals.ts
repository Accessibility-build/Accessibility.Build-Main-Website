// Why a paid or metered tool run was refused before any work started, in a form the browser can
// act on: a sentence to show, plus the facts behind it so the page can offer the right next step
// (buy credits, create an account, wait) instead of a dead-end message.
//
// Server actions RETURN these. Next.js hides the message of an error thrown from a server action
// in production, so a thrown "Insufficient credits" reaches the visitor as a generic failure.
//
// Pure and client-safe: types only from the server modules.

import type { TrialReason } from "@/lib/trial-usage"

export type ToolRefusal =
  | { code: "insufficient_credits"; balance: number; required: number }
  | { code: "free_use_spent"; reason: TrialReason; /** ISO time the next free run opens, when known. */ resetAt: string | null }
  | { code: "account"; reason: "user_not_found" | "account_inactive" }
  | { code: "unavailable" }

export interface RefusedRun {
  message: string
  refusal: ToolRefusal
}

/** What reserveCredits answers when it takes nothing. */
export interface CreditShortfall {
  reason: "insufficient_credits" | "user_not_found" | "account_inactive"
  balance: number
  required: number
}

const credits = (amount: number) => `${amount} credit${amount === 1 ? "" : "s"}`

/**
 * The refusal for a signed-in user whose credits could not be reserved. `run` names one run with
 * its article, for example "An audit" or "A mobile check".
 */
export function creditRefusal(shortfall: CreditShortfall, run: string): RefusedRun {
  if (shortfall.reason === "user_not_found") {
    return {
      message: "We could not find your account record. Sign out, sign back in and try again.",
      refusal: { code: "account", reason: "user_not_found" },
    }
  }
  if (shortfall.reason === "account_inactive") {
    return {
      message: "Your account is inactive, so credits cannot be used. Contact support to restore access.",
      refusal: { code: "account", reason: "account_inactive" },
    }
  }
  const balance = Math.max(0, Math.floor(shortfall.balance))
  return {
    message: `${run} costs ${credits(shortfall.required)} and your balance is ${credits(balance)}. Nothing was charged.`,
    refusal: { code: "insufficient_credits", balance, required: shortfall.required },
  }
}

/** The refusal for an anonymous visitor whose free run could not be reserved. The message is the trial module's own. */
export function trialRefusal(trial: { message: string; reason: TrialReason; resetAt: Date }): RefusedRun {
  const waits = trial.reason === "tool_limit" || trial.reason === "trial_limit" || trial.reason === "in_progress"
  return {
    message: trial.message,
    refusal:
      trial.reason === "unavailable" || trial.reason === "unverified"
        ? { code: "unavailable" }
        : { code: "free_use_spent", reason: trial.reason, resetAt: waits ? trial.resetAt.toISOString() : null },
  }
}

/** The refusal when the balance or the free allowance could not be read at all. Fails closed. */
export function unavailableRefusal(): RefusedRun {
  return {
    message: "We could not check your allowance just now, so the run did not start. Nothing was charged. Please try again in a moment.",
    refusal: { code: "unavailable" },
  }
}

export interface RefusalNextStep {
  href: string
  label: string
  /** One sentence shown beside the link. */
  detail: string
}

/** Where to send the visitor after a refusal. Null when waiting or retrying is the only step. */
export function refusalNextStep(refusal: ToolRefusal): RefusalNextStep | null {
  switch (refusal.code) {
    case "insufficient_credits": {
      const short = Math.max(1, refusal.required - refusal.balance)
      return {
        href: "/pricing",
        label: "See credit packs",
        detail: `You need ${credits(short)} more. Packs are one-time purchases with no subscription, and the credits are added as soon as the payment clears.`,
      }
    }
    case "free_use_spent":
      if (refusal.reason === "in_progress") return null
      return {
        href: "/sign-up",
        label: "Create a free account",
        detail: "An account starts with 100 free credits and keeps a history of what you run.",
      }
    case "account":
      return { href: "/contact?topic=billing", label: "Contact support", detail: "I can look at the account and put it right." }
    default:
      return null
  }
}
