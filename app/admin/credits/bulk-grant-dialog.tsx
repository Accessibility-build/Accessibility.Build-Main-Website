"use client"

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  CREDIT_REASON_MAX_LENGTH,
  CREDIT_REASON_MIN_LENGTH,
  MAX_BULK_CREDITS_PER_ACCOUNT,
  bulkGrantTotal,
  checkCreditAmount,
  checkCreditReason,
} from "@/app/api/admin/credits/rules"
import {
  accountsGranted,
  newSubmissionKey,
  processBulkGrant,
  readSavedBulkGrant,
  startBulkGrantRun,
  writeSavedBulkGrant,
  type BulkGrantRun,
} from "@/app/admin/credits/bulk-grant"

const plural = (count: number, one: string, many: string) => `${count.toLocaleString()} ${count === 1 ? one : many}`

/** Says how a bulk run ended, as a toast: finished, stopped part-way, or not started at all. */
export function announceBulkGrant(run: BulkGrantRun) {
  const granted = accountsGranted(run)
  const total = `${(granted * run.amount).toLocaleString()} credits in total`

  if (run.state === "done") {
    toast.success("Bulk grant finished", {
      description: `${plural(run.amount, "credit", "credits")} each to ${plural(granted, "account", "accounts")} (${total}).${
        run.alreadyGranted > 0
          ? ` ${plural(run.alreadyGranted, "account", "accounts")} had it from an earlier attempt and did not get it twice.`
          : ""
      }`,
    })
    return
  }

  const left = run.pendingUserIds.length
  if (granted > 0) {
    toast.warning("Bulk grant stopped part-way", {
      description: `${granted.toLocaleString()} of ${plural(run.totalAccounts, "account", "accounts")} granted (${total}); ${left.toLocaleString()} still to go. ${run.note ?? ""} Use Resume to finish.`,
      duration: 15000,
    })
    return
  }

  toast.error("No credits were granted", {
    description: `${run.note ?? "The grant could not be saved."} Use Resume to try again; nobody can be granted twice.`,
    duration: 15000,
  })
}

/**
 * Runs bulk grants for a screen: sends a run, resumes a stopped one, and keeps an unfinished
 * run in this browser so a reload does not lose its place. One run at a time: a second start
 * while one is sending is ignored. `onSettled` runs after every attempt, to reload the numbers.
 */
export function useBulkGrantRunner(onSettled?: () => void | Promise<void>) {
  const [run, setRun] = useState<BulkGrantRun | null>(null)
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const settled = useRef(onSettled)

  useEffect(() => {
    settled.current = onSettled
  }, [onSettled])

  // A run left unfinished by an earlier visit. Read after mount: the server has no storage.
  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (cancelled || inFlight.current) return
      const saved = readSavedBulkGrant()
      if (saved) setRun(saved)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const execute = useCallback(async (start: BulkGrantRun) => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    try {
      const finished = await processBulkGrant(start, (next) => {
        setRun(next)
        writeSavedBulkGrant(next)
      })
      announceBulkGrant(finished)
    } finally {
      inFlight.current = false
      setBusy(false)
      await settled.current?.()
    }
  }, [])

  const resume = useCallback(() => {
    if (run && run.state === "stopped") void execute(run)
  }, [execute, run])

  const dismiss = useCallback(() => {
    if (inFlight.current) return
    writeSavedBulkGrant(null)
    setRun(null)
  }, [])

  /** True while a run is sending or is stopped and waiting to be resumed or dismissed. */
  const unfinished = Boolean(run && run.state !== "done")

  return { run, busy, unfinished, start: execute, resume, dismiss }
}

type BulkGrantDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Who the grant is for, in words that finish "Grant credits to ...": "all accounts", "3 selected accounts". */
  audienceLabel: string
  /** The accounts that will be granted. Null while the list is loading. */
  userIds: string[] | null
  audienceError?: string | null
  /** Shown as a list to check, when the screen knows who the accounts are. */
  accountNames?: string[]
  /** Extra controls above the form, for example the audience choice on the Credits screen. */
  children?: ReactNode
  /** Called with the run to carry out. The screen closes the dialog, sends it and shows the progress. */
  onConfirm: (run: BulkGrantRun) => void
  /**
   * Passed to the dialog. By default focus goes back to the button that opened it; a screen
   * whose trigger disappears on confirm prevents that and focuses the progress heading instead.
   */
  onCloseAutoFocus?: (event: Event) => void
}

/**
 * The form and confirmation for granting the same number of credits to many
 * accounts. It states how many accounts and how many credits in total, and the
 * count has to be typed before the button works. The run key is made when the
 * dialog opens, so everything sent from one opening is one run.
 */
export function BulkGrantDialog(props: BulkGrantDialogProps) {
  if (!props.open) return null
  return <BulkGrantForm {...props} />
}

function BulkGrantForm({
  onOpenChange,
  audienceLabel,
  userIds,
  audienceError,
  accountNames,
  children,
  onConfirm,
  onCloseAutoFocus,
}: BulkGrantDialogProps) {
  const id = useId()
  const [runKey] = useState(newSubmissionKey)
  const [amountText, setAmountText] = useState("")
  const [reasonText, setReasonText] = useState("")
  const [confirmText, setConfirmText] = useState("")
  const [errors, setErrors] = useState<{ amount?: string; reason?: string; confirm?: string }>({})
  const amountRef = useRef<HTMLInputElement>(null)
  const reasonRef = useRef<HTMLTextAreaElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  const accountCount = userIds?.length ?? 0
  const amount = Number(amountText)
  const amountValid = amountText.trim() !== "" && checkCreditAmount(amount, { ceiling: MAX_BULK_CREDITS_PER_ACCOUNT }).ok
  const total = amountValid ? bulkGrantTotal(accountCount, amount) : 0
  const ready = userIds !== null && accountCount > 0

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!userIds || accountCount === 0) return

    const next: typeof errors = {}
    // An empty box is not a number: NaN makes the check answer "must be a whole number".
    const checkedAmount = checkCreditAmount(amountText.trim() === "" ? Number.NaN : amount, {
      ceiling: MAX_BULK_CREDITS_PER_ACCOUNT,
    })
    if (!checkedAmount.ok) next.amount = `${checkedAmount.error}.`

    const checkedReason = checkCreditReason(reasonText)
    if (!checkedReason.ok) next.reason = `${checkedReason.error}.`

    if (confirmText.trim() !== String(accountCount)) {
      next.confirm = `Type ${accountCount} to confirm the number of accounts.`
    }

    setErrors(next)
    if (!checkedAmount.ok) {
      amountRef.current?.focus()
      return
    }
    if (!checkedReason.ok) {
      reasonRef.current?.focus()
      return
    }
    if (next.confirm) {
      confirmRef.current?.focus()
      return
    }

    onConfirm(
      startBulkGrantRun({
        runKey,
        amount: checkedAmount.amount,
        reason: checkedReason.reason,
        audienceLabel,
        userIds,
      })
    )
  }

  const statementId = `${id}-statement`

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Grant credits to {audienceLabel}</DialogTitle>
          <DialogDescription>
            Every account gets the same amount. Each grant is written to that account&apos;s ledger, and the run to the
            audit log.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {children}

          {/* Announces the count when it arrives or changes. */}
          <div role="status" className="rounded-md bg-slate-100 p-3 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-100">
            {userIds === null && !audienceError ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Counting the accounts
              </span>
            ) : audienceError ? null : accountCount === 0 ? (
              "No accounts match, so there is nothing to grant."
            ) : (
              <>
                <strong>{accountCount.toLocaleString()}</strong> {accountCount === 1 ? "account" : "accounts"} will be
                granted credits.
              </>
            )}
          </div>
          {audienceError ? (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {audienceError}
            </p>
          ) : null}

          {accountNames && accountNames.length > 0 ? (
            <div
              role="region"
              aria-label="Accounts that will be granted credits"
              tabIndex={0}
              className="relative max-h-32 overflow-y-auto rounded-md border border-slate-200 p-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-slate-700"
            >
              <ul className="space-y-1">
                {accountNames.map((name) => (
                  <li key={name} className="break-all text-slate-800 dark:text-slate-200">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={`${id}-amount`}>Credits for each account</Label>
            <Input
              ref={amountRef}
              id={`${id}-amount`}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_BULK_CREDITS_PER_ACCOUNT}
              step={1}
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={errors.amount ? `${id}-amount-error ${id}-amount-hint` : `${id}-amount-hint`}
            />
            <p id={`${id}-amount-hint`} className="text-xs text-muted-foreground">
              A whole number, up to {MAX_BULK_CREDITS_PER_ACCOUNT.toLocaleString()} for each account in a bulk grant.
            </p>
            {errors.amount ? (
              <p id={`${id}-amount-error`} className="text-sm text-red-700 dark:text-red-300">
                {errors.amount}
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
              aria-invalid={errors.reason ? true : undefined}
              aria-describedby={errors.reason ? `${id}-reason-error ${id}-reason-hint` : `${id}-reason-hint`}
            />
            <p id={`${id}-reason-hint`} className="text-xs text-muted-foreground">
              Required, at least {CREDIT_REASON_MIN_LENGTH} characters. It is saved on every account&apos;s ledger.
            </p>
            {errors.reason ? (
              <p id={`${id}-reason-error`} className="text-sm text-red-700 dark:text-red-300">
                {errors.reason}
              </p>
            ) : null}
          </div>

          <div className="space-y-2 rounded-md border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
            <p id={statementId} className="font-semibold">
              {ready && amountValid
                ? `This grants ${amount.toLocaleString()} ${amount === 1 ? "credit" : "credits"} to each of ${accountCount.toLocaleString()} ${accountCount === 1 ? "account" : "accounts"}: ${total.toLocaleString()} credits in total.`
                : "Enter an amount to see the total that will be granted."}
            </p>
            <p>
              A bulk grant cannot be taken back in bulk. Credits are removed one account at a time, on the Users screen.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-confirm`}>
                Type {ready ? accountCount : "the number of accounts"} to confirm the number of accounts
              </Label>
              <Input
                ref={confirmRef}
                id={`${id}-confirm`}
                inputMode="numeric"
                autoComplete="off"
                className="max-w-[12rem] bg-white text-slate-950 dark:bg-slate-950 dark:text-white"
                value={confirmText}
                onChange={(event) => setConfirmText(event.target.value)}
                aria-invalid={errors.confirm ? true : undefined}
                aria-describedby={errors.confirm ? `${id}-confirm-error ${statementId}` : statementId}
              />
              {errors.confirm ? (
                <p id={`${id}-confirm-error`} className="text-sm font-medium text-red-800 dark:text-red-200">
                  {errors.confirm}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" aria-disabled={!ready ? true : undefined}>
              {ready && amountValid
                ? `Grant ${total.toLocaleString()} credits to ${accountCount.toLocaleString()} ${accountCount === 1 ? "account" : "accounts"}`
                : "Grant credits"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Progress and outcome of a bulk grant. Stays on the page after the run, so
 * the result is still there when the toast has gone, and offers Resume when
 * the run stopped part-way.
 */
export function BulkGrantProgress({
  run,
  busy,
  onResume,
  onDismiss,
  headingRef,
}: {
  run: BulkGrantRun
  /** True while requests are being sent. */
  busy: boolean
  onResume: () => void
  onDismiss: () => void
  /** The heading can take focus, so a screen can move focus here when a run starts. */
  headingRef?: Ref<HTMLHeadingElement>
}) {
  const id = useId()
  const done = accountsGranted(run)
  const left = run.pendingUserIds.length
  const working = busy || run.state === "running"
  const heading =
    run.state === "done"
      ? "Bulk grant finished"
      : run.state === "stopped"
        ? "Bulk grant stopped before it finished"
        : "Granting credits"

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className={cn(
        "space-y-3 rounded-md p-4 text-sm",
        run.state === "stopped"
          ? "border-2 border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
          : "border border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
      )}
    >
      <h2
        id={`${id}-heading`}
        ref={headingRef}
        tabIndex={-1}
        className="text-base font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {heading}
      </h2>

      <div>
        <Label htmlFor={`${id}-progress`}>
          {done.toLocaleString()} of {run.totalAccounts.toLocaleString()} accounts granted
        </Label>
        <progress id={`${id}-progress`} className="mt-2 block h-2 w-full" max={Math.max(run.totalAccounts, 1)} value={done} />
      </div>

      {/* Updated once per batch, so a screen reader hears steady progress, not a stream. */}
      <p role="status">
        {run.amount.toLocaleString()} {run.amount === 1 ? "credit" : "credits"} each to {run.audienceLabel}.{" "}
        {done.toLocaleString()} of {run.totalAccounts.toLocaleString()} accounts now have the grant (
        {(done * run.amount).toLocaleString()} credits in total)
        {run.alreadyGranted > 0
          ? `; ${run.alreadyGranted.toLocaleString()} of them had already been granted by an earlier attempt and were not granted again`
          : ""}
        . {left > 0 ? `${left.toLocaleString()} still to go.` : "Nobody is left."}
      </p>

      {run.note ? <p className="font-medium">{run.note}</p> : null}

      {run.failures.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5">
          {run.failures.slice(0, 5).map((failure) => (
            <li key={failure.userId} className="break-all">
              {failure.userId}: {failure.error}
            </li>
          ))}
          {run.failures.length > 5 ? <li>and {(run.failures.length - 5).toLocaleString()} more</li> : null}
        </ul>
      ) : null}

      {run.state === "stopped" ? (
        <p>
          Resuming sends only the accounts still to go, with the same amount and reason. Nobody who already has this
          grant gets it again.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {/* One button for every state, so keyboard focus stays on it when a resumed run starts and ends. */}
        <Button
          type="button"
          size="sm"
          variant={run.state === "stopped" ? "default" : "outline"}
          aria-disabled={working ? true : undefined}
          onClick={() => {
            if (working) return
            if (run.state === "stopped") onResume()
            else onDismiss()
          }}
        >
          {working ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {working ? "Granting" : run.state === "stopped" ? `Resume (${left.toLocaleString()} to go)` : "Dismiss"}
        </Button>
        {run.state === "stopped" && !working ? (
          <Button type="button" variant="outline" size="sm" onClick={onDismiss}>
            Leave it at {done.toLocaleString()} and dismiss
          </Button>
        ) : null}
      </div>
    </section>
  )
}
