"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { ALLOW_URL, SIGNATURE_NOTE, allowGuides, type AllowStep, type BlockKind } from "@/lib/bot/allow"
import { cn } from "@/lib/utils"
import { inlineLink, muted, quietButton } from "./styles"

/** What to change on a site so our bot can open its pages. The heading above it belongs to the caller. */
export function AllowBot({ block, url, level = 3 }: { block: BlockKind; url: string; level?: 2 | 3 | 4 }) {
  const guides = allowGuides(block, url)
  const Title = `h${level}` as "h2" | "h3" | "h4"
  return (
    <div className="min-w-0">
      <div className={cn("grid gap-x-10 gap-y-8", guides.length > 1 && "lg:grid-cols-2")}>
        {guides.map((guide) => (
          <div key={guide.title} className="min-w-0">
            <Title className="text-sm font-semibold text-slate-950 dark:text-white">{guide.title}</Title>
            <ol className="mt-2 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-800 marker:font-medium marker:text-slate-600 dark:text-slate-200 dark:marker:text-slate-400">
              {guide.steps.map((step) => (
                <li key={step.text} className="break-words pl-1">
                  {step.text}
                  {step.copy && <CopyBox copy={step.copy} where={guide.title} />}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {block === "firewall" && <p className={cn(muted, "mt-6 max-w-3xl text-slate-700 dark:text-slate-300")}>{SIGNATURE_NOTE}</p>}
      <p className={cn(muted, "mt-6 text-slate-700 dark:text-slate-300", block === "firewall" && "mt-3")}>
        Does someone else run the site? Send them this page:{" "}
        <a href={ALLOW_URL} target="_blank" rel="noopener noreferrer" className={cn(inlineLink, "whitespace-nowrap")}>
          {ALLOW_URL.replace("https://", "")}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  )
}

/** Text to copy exactly. `where` tells two buttons that copy the same thing apart. */
function CopyBox({ copy, where }: { copy: NonNullable<AllowStep["copy"]>; where: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const run = async () => {
    try {
      await navigator.clipboard.writeText(copy.value)
      setState("copied")
      window.setTimeout(() => setState("idle"), 2500)
    } catch {
      setState("failed")
    }
  }
  return (
    <div className="mt-2">
      <div className="flex flex-col items-start gap-2 sm:flex-row">
        <code className="w-full min-w-0 whitespace-pre-wrap break-words rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-xs leading-6 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:w-auto sm:max-w-md sm:flex-1">{copy.value}</code>
        <button type="button" onClick={() => void run()} className={cn(quietButton, "shrink-0")}>
          {state === "copied" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          Copy<span className="sr-only"> the {copy.name} ({where})</span>
        </button>
      </div>
      <p role="status" className={cn(state !== "idle" && "mt-1")}>{state === "copied" ? "Copied." : state === "failed" ? "Copying was blocked. Select the text and copy it." : ""}</p>
    </div>
  )
}
