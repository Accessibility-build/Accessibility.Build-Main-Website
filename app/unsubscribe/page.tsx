import Link from "next/link"
import { Button } from "@/components/ui/button"
import { company } from "@/lib/company"
import { createMetadata } from "@/lib/metadata"
import {
  UNSUBSCRIBE_LINK_MAX_AGE_DAYS,
  maskEmailAddress,
  verifyUnsubscribeToken,
} from "@/lib/email/unsubscribe-token"
import { confirmUnsubscribe } from "./actions"

export const metadata = createMetadata({
  title: "Unsubscribe From Accessibility.build Email",
  description: "Stop newsletter issues and announcements from Accessibility.build. Opening this page changes nothing until you confirm.",
  noIndex: true,
})

type UnsubscribePageProps = {
  searchParams?: Promise<{ token?: string | string[]; status?: string | string[] }>
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

const linkClass = "font-medium text-primary underline underline-offset-4"

function WriteInstead() {
  return (
    <>
      or write to{" "}
      <a href={`mailto:${company.email}`} className={linkClass}>
        {company.email}
      </a>{" "}
      from the address you want removed.
    </>
  )
}

/** What unsubscribing does not stop, said the same way in every state that needs it. */
function StillArrives() {
  return (
    <p className="mt-4 text-muted-foreground">
      Receipts, course access emails and replies to messages you send me are not marketing, so they still arrive.
    </p>
  )
}

function UnsubscribeForm({ token, label }: { token: string; label: string }) {
  return (
    <form action={confirmUnsubscribe} className="mt-8">
      <input type="hidden" name="token" value={token} />
      <Button type="submit" size="lg">
        {label}
      </Button>
    </form>
  )
}

export default async function UnsubscribePage({ searchParams }: UnsubscribePageProps) {
  const params = searchParams ? await searchParams : undefined
  const token = first(params?.token)
  const status = first(params?.status)
  const check = verifyUnsubscribeToken(token)

  // A person only sees "unsubscribed" for a link that is genuine. The action
  // redirects here with status=done after it has saved the change.
  if (check.status === "ok" && token) {
    const address = <strong className="break-words text-foreground">{maskEmailAddress(check.email)}</strong>

    if (status === "done") {
      return (
        <div className="container mx-auto max-w-xl px-4 py-16 sm:py-24">
          <h1 className="text-3xl font-bold tracking-tight">You are unsubscribed</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            I will not send newsletter issues or announcements to {address} again.
          </p>
          <StillArrives />
          <p className="mt-8">
            Changed your mind?{" "}
            <Link href="/newsletter" className={linkClass}>
              Subscribe again on the newsletter page
            </Link>
            .
          </p>
        </div>
      )
    }

    if (status === "error") {
      return (
        <div className="container mx-auto max-w-xl px-4 py-16 sm:py-24">
          <h1 className="text-3xl font-bold tracking-tight">That did not save</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Something went wrong on my side and {address} is still subscribed. Press the button to try again,{" "}
            <WriteInstead />
          </p>
          <UnsubscribeForm token={token} label="Try again" />
        </div>
      )
    }

    return (
      <div className="container mx-auto max-w-xl px-4 py-16 sm:py-24">
        {/* The brand name never breaks across lines, so the heading scales down on narrow screens instead. */}
        <h1 className="text-[clamp(1.375rem,6.5vw,1.875rem)] font-bold leading-tight tracking-tight">
          Unsubscribe from <span className="whitespace-nowrap">Accessibility.build</span> email
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Press the button and I will stop sending newsletter issues and announcements to {address}. Nothing changes
          until you press it.
        </p>
        <StillArrives />
        <UnsubscribeForm token={token} label="Unsubscribe" />
        <p className="mt-6 text-sm text-muted-foreground">To stay subscribed, close this page.</p>
      </div>
    )
  }

  if (check.status === "expired" || status === "expired") {
    return (
      <div className="container mx-auto max-w-xl px-4 py-16 sm:py-24">
        <h1 className="text-3xl font-bold tracking-tight">This unsubscribe link has expired</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Unsubscribe links work for {UNSUBSCRIBE_LINK_MAX_AGE_DAYS} days after the email was sent. Use the link in the
          footer of a more recent email, <WriteInstead />
        </p>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-xl px-4 py-16 sm:py-24">
      <h1 className="text-3xl font-bold tracking-tight">This unsubscribe link does not work</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        It may have been copied incompletely. Open the email again and use the link in its footer, <WriteInstead />
      </p>
    </div>
  )
}
