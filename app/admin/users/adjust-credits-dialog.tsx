"use client"

import { useEffect, useId, useRef, useState } from "react"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  CREDIT_REASON_MAX_LENGTH,
  CREDIT_REASON_MIN_LENGTH,
  MAX_CREDITS_PER_GRANT,
  checkCreditAmount,
  checkCreditReason,
  planCreditAdjustment,
} from "@/app/api/admin/credits/rules"
import { newSubmissionKey } from "@/app/admin/credits/bulk-grant"

export type CreditTarget = {
  id: string
  email: string
  credits: number
}

type Mode = "add" | "remove"
type FieldErrors = { amount?: string; reason?: string }

type DialogProps = {
  /** The account to change. Null keeps the dialog closed. */
  target: CreditTarget | null
  onClose: () => void
  /** Called after the balance changed, so the screen can reload its numbers. */
  onDone: () => void | Promise<void>
}

/**
 * Adds credits to one account or takes them away.
 *
 * Two steps: fill in the change, then read a statement of exactly what will
 * happen and confirm it. Each time the dialog opens it makes one idempotency
 * key and sends it with every attempt, so a double click, or pressing the
 * button again after a lost response, changes the balance once.
 */
export function AdjustCreditsDialog({ target, onClose, onDone }: DialogProps) {
  if (!target) return null
  // Keyed by account: opening the dialog for someone else starts from an empty form and a new key.
  return <AdjustCreditsForm key={target.id} target={target} onClose={onClose} onDone={onDone} />
}

function AdjustCreditsForm({ target, onClose, onDone }: DialogProps & { target: CreditTarget }) {
  const id = useId()
  const [mode, setMode] = useState<Mode>("add")
  const [amountText, setAmountText] = useState("")
  const [reasonText, setReasonText] = useState("")
  const [step, setStep] = useState<"edit" | "review">("edit")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submissionKey] = useState(newSubmissionKey)
  const inFlight = useRef(false)
  const reviewRef = useRef<HTMLDivElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const reasonRef = useRef<HTMLTextAreaElement>(null)

  // The review step replaces the form, so focus moves to the statement that replaced it.
  useEffect(() => {
    if (step === "review") reviewRef.current?.focus()
  }, [step])

  const magnitude = Number(amountText)
  const signedAmount = mode === "add" ? magnitude : -magnitude
  const removable = Math.min(MAX_CREDITS_PER_GRANT, target.credits)
  const verb = mode === "add" ? "Add" : "Remove"
  const unit = magnitude === 1 ? "credit" : "credits"

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {}

    if (amountText.trim() === "" || !Number.isInteger(magnitude) || magnitude <= 0) {
      errors.amount = "Enter a whole number of credits, 1 or more."
    } else {
      const checked = checkCreditAmount(signedAmount, { allowRemoval: true })
      if (!checked.ok) {
        errors.amount = `${checked.error}.`
      } else if (!planCreditAdjustment(target.credits, signedAmount).ok) {
        errors.amount = `This account has ${target.credits.toLocaleString()} credits, so at most ${target.credits.toLocaleString()} can be removed.`
      }
    }

    const reason = checkCreditReason(reasonText)
    if (!reason.ok) errors.reason = `${reason.error}.`

    return errors
  }

  const goToReview = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    const errors = validate()
    setFieldErrors(errors)

    if (errors.amount) amountRef.current?.focus()
    else if (errors.reason) reasonRef.current?.focus()
    else setStep("review")
  }

  const backToEdit = () => {
    setStep("edit")
    requestAnimationFrame(() => amountRef.current?.focus())
  }

  const submit = async () => {
    // The ref stops a second click that lands before the button has re-rendered.
    if (inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(target.id)}/credits`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-idempotency-key": submissionKey },
        body: JSON.stringify({ amount: signedAmount, reason: reasonText, idempotencyKey: submissionKey }),
      })
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string
        message?: string
        replayed?: boolean
        code?: string
      }

      if (!response.ok) {
        const message = payload.error || "The balance could not be changed."
        setError(message)
        toast.error("Credits not changed", { description: message })
        // The balance on screen was out of date: reload it so the next attempt starts from the real one.
        if (payload.code === "would_go_negative") await onDone()
        return
      }

      const summary =
        payload.message || `${mode === "add" ? "Granted" : "Removed"} ${magnitude.toLocaleString()} ${unit}.`
      if (payload.replayed) {
        toast.info(`No further change for ${target.email}`, { description: summary })
      } else {
        toast.success(`Credits ${mode === "add" ? "granted to" : "removed from"} ${target.email}`, {
          description: summary,
        })
      }

      await onDone()
      onClose()
    } catch {
      const message =
        "The request did not finish, so it is not known whether the balance changed. Press the button again: the same request cannot be applied twice."
      setError(message)
      toast.error("No answer from the server", { description: message })
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  const amountErrorId = `${id}-amount-error`
  const amountHintId = `${id}-amount-hint`
  const reasonErrorId = `${id}-reason-error`
  const reasonHintId = `${id}-reason-hint`

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !inFlight.current) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="break-words leading-snug">Change credits for {target.email}</DialogTitle>
          <DialogDescription>
            Current balance: {target.credits.toLocaleString()} credits. The change and its reason are written to this
            account&apos;s ledger and to the audit log.
          </DialogDescription>
        </DialogHeader>

        {step === "edit" ? (
          <form onSubmit={goToReview} className="space-y-4" noValidate>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">What to do</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {(["add", "remove"] as const).map((option) => (
                  <label key={option} className="flex min-h-[24px] items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={`${id}-mode`}
                      className="h-4 w-4 accent-teal-700"
                      checked={mode === option}
                      onChange={() => {
                        setMode(option)
                        setFieldErrors({})
                      }}
                    />
                    {option === "add" ? "Add credits" : "Remove credits"}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-amount`}>Credits to {mode === "add" ? "add" : "remove"}</Label>
              <Input
                ref={amountRef}
                id={`${id}-amount`}
                type="number"
                inputMode="numeric"
                min={1}
                max={mode === "add" ? MAX_CREDITS_PER_GRANT : Math.max(1, removable)}
                step={1}
                value={amountText}
                onChange={(event) => setAmountText(event.target.value)}
                aria-invalid={fieldErrors.amount ? true : undefined}
                aria-describedby={fieldErrors.amount ? `${amountErrorId} ${amountHintId}` : amountHintId}
              />
              <p id={amountHintId} className="text-xs text-muted-foreground">
                {mode === "add"
                  ? `A whole number, up to ${MAX_CREDITS_PER_GRANT.toLocaleString()} in one grant.`
                  : `A whole number. A balance cannot go below zero, so up to ${removable.toLocaleString()} can be removed.`}
              </p>
              {fieldErrors.amount ? (
                <p id={amountErrorId} className="text-sm text-red-700 dark:text-red-300">
                  {fieldErrors.amount}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-reason`}>Reason</Label>
              <Textarea
                ref={reasonRef}
                id={`${id}-reason`}
                value={reasonText}
                maxLength={CREDIT_REASON_MAX_LENGTH}
                onChange={(event) => setReasonText(event.target.value)}
                aria-invalid={fieldErrors.reason ? true : undefined}
                aria-describedby={fieldErrors.reason ? `${reasonErrorId} ${reasonHintId}` : reasonHintId}
              />
              <p id={reasonHintId} className="text-xs text-muted-foreground">
                Required, at least {CREDIT_REASON_MIN_LENGTH} characters. For example: refund for a failed audit on 12
                December.
              </p>
              {fieldErrors.reason ? (
                <p id={reasonErrorId} className="text-sm text-red-700 dark:text-red-300">
                  {fieldErrors.reason}
                </p>
              ) : null}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">Review change</Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div
              ref={reviewRef}
              tabIndex={-1}
              className="space-y-2 rounded-md border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:bg-amber-950/40 dark:text-amber-100"
            >
              <p className="break-words font-semibold">
                {verb} {magnitude.toLocaleString()} {unit} {mode === "add" ? "to" : "from"} {target.email}
              </p>
              <p>
                The balance goes from {target.credits.toLocaleString()} to{" "}
                {(target.credits + signedAmount).toLocaleString()} credits.
              </p>
              <p className="break-words">Reason: {reasonText.trim()}</p>
            </div>

            {/* Always in the page, so an error added later is announced. */}
            <div role="alert">
              {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={backToEdit} disabled={submitting}>
                Back
              </Button>
              <Button
                type="button"
                onClick={submit}
                // Kept focusable while it works, so focus does not jump away mid-request.
                aria-disabled={submitting ? true : undefined}
                className={cn(mode === "remove" && "bg-red-700 text-white hover:bg-red-800")}
              >
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {submitting ? "Saving" : `${verb} ${magnitude.toLocaleString()} ${unit}`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
