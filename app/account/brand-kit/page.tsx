import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { KitDownload } from "@/components/brand-kit/kit-download"
import { listOwnedKits } from "@/lib/brand-kit/store"
import { getCourseViewer } from "@/lib/courses/access"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Your Brand Color Kit", robots: { index: false, follow: false } }

export default async function BrandKitPage() {
  const viewer = await getCourseViewer()
  if (!viewer) redirect(`/sign-in?redirect_url=${encodeURIComponent("/account/brand-kit")}`)
  const kits = await listOwnedKits(viewer)
  const link = "font-medium text-blue-700 dark:text-blue-400 underline underline-offset-2"
  return (
    <div className="min-h-screen bg-white pt-12 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Your Brand Color Kit</h1>
        {kits.length ? (
          <p className="mt-3 text-slate-700 dark:text-slate-300">Check the name and colors, then download your files. You can come back, change a color and download again.</p>
        ) : (
          <p className="mt-3 text-slate-700 dark:text-slate-300">
            There is no kit bought with {viewer.email || "this account"}. If you paid with another email address, sign in with that one. You can also <Link href="/brand-color-kit" className={link}>see what the kit includes</Link>.
          </p>
        )}
        {kits.map((kit, i) => (
          <section key={kit.id} aria-labelledby={kits.length > 1 ? `kit-${kit.id}` : undefined} className="mt-10">
            {kits.length > 1 ? <h2 id={`kit-${kit.id}`} className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">Kit {i + 1}{kit.input ? `: ${kit.input.brand}` : ""}</h2> : null}
            <KitDownload id={kit.id} input={kit.input} />
          </section>
        ))}
        {kits.length ? <p className="mt-12"><Link href="/account/downloads" className={link}>All your purchases</Link></p> : null}
      </div>
    </div>
  )
}
