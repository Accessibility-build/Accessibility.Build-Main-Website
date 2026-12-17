import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { currentUser } from "@clerk/nextjs/server"
import { OnboardingClient } from "@/components/auth/onboarding-client"
import { safeAuthRedirect } from "@/lib/auth-redirect"
import { getUser } from "@/lib/credits"

export const metadata: Metadata = {
  title: "Set Up Your Account",
  description: "Choose practical Accessibility.build preferences and start using the tools and resources relevant to your work.",
  robots: { index: false, follow: false },
}

type OnboardingPageProps = {
  searchParams?: Promise<{ next?: string | string[]; edit?: string | string[] }>
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const clerkUser = await currentUser()
  const params = searchParams ? await searchParams : undefined
  const nextPath = safeAuthRedirect(params?.next, "/dashboard")

  if (!clerkUser) {
    // Keeps ?edit=1, so someone whose session ended returns to their answers rather than the dashboard.
    const returnQuery = new URLSearchParams()
    if (nextPath !== "/dashboard") returnQuery.set("next", nextPath)
    if (params?.edit === "1") returnQuery.set("edit", "1")
    const returnPath = returnQuery.size ? `/onboarding?${returnQuery}` : "/onboarding"
    redirect(`/sign-in?redirect_url=${encodeURIComponent(returnPath)}`)
  }

  const user = await getUser()
  const metadata = user.metadata && typeof user.metadata === "object" && !Array.isArray(user.metadata)
    ? user.metadata as Record<string, unknown>
    : {}

  // ?edit=1 comes from "Change your answers" on the dashboard; the form opens with the saved answers.
  const editing = metadata.onboardingCompleted === true && params?.edit === "1"
  if (metadata.onboardingCompleted === true && !editing) {
    redirect(nextPath)
  }

  return (
    <OnboardingClient
      nextPath={nextPath}
      firstName={clerkUser.firstName || undefined}
      initialRole={typeof metadata.accessibilityRole === "string" ? metadata.accessibilityRole : undefined}
      initialGoals={Array.isArray(metadata.accessibilityGoals) ? metadata.accessibilityGoals.filter((goal): goal is string => typeof goal === "string") : []}
      editing={editing}
    />
  )
}
