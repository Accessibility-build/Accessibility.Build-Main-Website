// What the Mobile Accessibility Checker's server action returns. A refusal or a failed scan comes
// back as `status: "failed"` with the reason, never as a thrown error: Next.js replaces the message
// of an error thrown from a server action in production, so the visitor would see a generic failure
// instead of "you need 2 credits" or "this site's robots.txt asks us not to load it".
//
// Client-safe: types only.

import type { MobileAccessibilityAuditResult } from "@/lib/mobile-accessibility-checker-types"
import type { ToolRefusal } from "@/lib/tools/tool-refusals"

export type MobileCheckOutcome =
  | { status: "completed"; result: MobileAccessibilityAuditResult }
  | {
      status: "failed"
      /** A sentence written for the visitor. */
      errorMessage: string
      /** Present when the run was refused before it started, so the page can offer the next step. */
      refusal?: ToolRefusal
    }
