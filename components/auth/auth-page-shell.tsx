import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Logo } from "@/components/logo"
import { AuthShowcase } from "@/components/auth/auth-showcase"
import { cn } from "@/lib/utils"

const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-4 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"

interface AuthPageShellProps {
  mode: "sign-in" | "sign-up"
  children: ReactNode
}

/** Clerk owns the form and its changing verification/recovery headings. */
export function AuthPageShell({ mode, children }: AuthPageShellProps) {
  const isSignUp = mode === "sign-up"

  return (
    <div
      data-auth-page={mode}
      className="grid min-h-dvh w-full min-w-0 bg-white text-slate-950 dark:bg-slate-950 dark:text-white lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]"
    >
      <div className="flex min-w-0 flex-col px-5 sm:px-10 lg:px-12">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 sm:py-7">
          <Link href="/" aria-label="Accessibility.build home" className={cn("inline-flex min-h-11 items-center gap-2.5 rounded-lg text-base font-semibold tracking-tight", focus)}>
            <Logo className="h-8 w-8" />
            <span className="whitespace-nowrap">
              Accessibility<span className="text-slate-500 dark:text-slate-400">.build</span>
            </span>
          </Link>
          <Link href="/" className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white", focus)}>
            <ArrowLeft aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4 shrink-0" />
            Back to website
          </Link>
        </header>

        <div className="flex flex-1 items-center py-8 sm:py-12">
          <section aria-label={isSignUp ? "Create an account" : "Sign in"} className="mx-auto w-full min-w-0 max-w-[24rem]">
            {children}
            <p className="mt-6 border-t border-slate-200 pt-5 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-400">
              {isSignUp ? "Welcome credits are included. No payment details required." : "Bought a course or template? Sign in with the email you used at checkout."}
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5 text-sm text-slate-600 dark:text-slate-400">
          <p>Accessibility.build</p>
          <nav aria-label="Account support">
            <ul className="flex flex-wrap gap-x-5">
              {[{ href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }, { href: "/contact", label: "Get help" }].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={cn("inline-flex min-h-11 items-center rounded hover:text-slate-950 hover:underline hover:underline-offset-4 dark:hover:text-white", focus)}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </footer>
      </div>

      <div className="hidden min-w-0 py-3.5 pr-3.5 lg:sticky lg:top-0 lg:block lg:h-dvh lg:max-h-[1100px] lg:self-start">
        <AuthShowcase />
      </div>
    </div>
  )
}
