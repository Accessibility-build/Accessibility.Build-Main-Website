import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import Link from "next/link"
import { createMetadata } from "@/lib/metadata"

export const metadata = createMetadata({
  title: "Android App Walkthrough | Accessibility.build",
  path: "/android/review",
  description: "Watch Build with Accessibility for Android: screen-access disclosure, consent choices, on-device capture, and audit findings. Captions and transcript included.",
  keywords: ["Android accessibility auditor", "Build with Accessibility walkthrough"],
})

const mediaPath = "/android/review"
const linkClass = "font-medium text-primary underline underline-offset-4 hover:decoration-2"
const transcript = [
  ["00:00", "Build with Accessibility: opening the signed Android 1.1.0 release."],
  ["00:02", "The welcome screen explains the three steps, and that the app finds some problems, not all."],
  ["00:08", "The full disclosure says what is read, where it stays and how to turn it off. Continue stays disabled until you agree."],
  ["00:22", "Choose Not now. The auditor opens with screen access off and explains that it cannot check other apps."],
  ["00:26", "Turn on screen access returns to the disclosure. The consent box is still unchecked."],
  ["00:31", "Agree to this use of screen data and continue. Then open Android Accessibility settings and choose Build with Accessibility."],
  ["00:36", "Android asks for confirmation before it turns on the accessibility service. Choose Allow, then go back to the app."],
  ["00:45", "Setup confirms that screen access is on. The floating capture button is on."],
  ["00:51", "Choose an app to check: search for Sample Shop, a test app with deliberate problems, and open it."],
  ["00:59", "On the basket screen, tap the floating button. The checks run on this device, and a message offers to show the 4 critical problems."],
  ["01:06", "The result leads with its count. The picture outlines and numbers the unlabeled back and heart buttons."],
  ["01:11", "The predicted TalkBack reading order is approximate. Testing with TalkBack is still necessary."],
  ["01:16", "Findings show severity, confidence and WCAG criteria. Each unlabeled button is described by the text beside it."],
  ["01:22", "A finding shows the affected control, what a user experiences, and how to fix it in Compose or Views."],
  ["01:28", "Back on Scan, open the manual checklist for the WCAG tests that automation cannot complete."],
  ["01:35", "Saved sessions keep captures and results together."],
  ["01:39", "Keyboard focus is clearly outlined. Audits stay on this device until you export them."],
] as const

export default function AndroidReviewPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Build with Accessibility for Android: Release walkthrough", url: "https://accessibility.build/android/review" }]} />
    <div className="container-wide py-12 lg:py-16">
      <article className="mx-auto max-w-3xl">
        <header className="border-b pb-8">
          <p className="text-sm font-semibold uppercase text-primary">Build with Accessibility for Android</p>
          <h1 className="mt-3 text-4xl font-semibold">Release walkthrough</h1>
          <p className="mt-4 text-lg leading-7 text-muted-foreground">
            See how version 1.1.0 explains screen access, respects your consent choices,
            and captures evidence for an accessibility audit.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Android 11 and later · 1 minute 46 seconds · Recorded <time dateTime="2026-12-16">16 December 2026</time>
          </p>
        </header>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "VideoObject",
              name: "Build with Accessibility for Android: Release walkthrough",
              description: "How version 1.1.0 explains screen access, respects consent choices, and captures evidence for an accessibility audit.",
              thumbnailUrl: `https://accessibility.build${mediaPath}/poster-1.1.0.png`,
              contentUrl: `https://accessibility.build${mediaPath}/walkthrough-1.1.0.mp4`,
              uploadDate: "2026-12-16",
              duration: "PT1M46S",
            }),
          }}
        />

        <section className="mt-8" aria-labelledby="video-heading">
          <h2 id="video-heading" className="text-2xl font-semibold">Watch the app in use</h2>
          <p id="video-description" className="mt-3 leading-7 text-muted-foreground">
            This silent recording shows the signed release using synthetic test data.
            It includes the full disclosure, declining access and reopening consent,
            Android service activation, a user-triggered capture of a test shop screen,
            and the audit workflow.
            English captions and a transcript describe the steps.
          </p>
          <video
            controls
            playsInline
            preload="metadata"
            width={1080}
            height={1920}
            poster={`${mediaPath}/poster-1.1.0.png`}
            aria-label="Build with Accessibility version 1.1.0 walkthrough"
            aria-describedby="video-description"
            className="mt-6 max-h-[75vh] w-full rounded-xl bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <source src={`${mediaPath}/walkthrough-1.1.0.mp4`} type="video/mp4" />
            <track src={`${mediaPath}/captions-1.1.0.vtt`} kind="captions" srcLang="en" label="English" default />
            Your browser does not support embedded video. Use the download link below or read the transcript.
          </video>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            <li><a href={`${mediaPath}/walkthrough-1.1.0.mp4`} download className={linkClass}>Download video (MP4, 3.3 MB)</a></li>
            <li><a href={`${mediaPath}/captions-1.1.0.vtt`} download className={linkClass}>Download English captions</a></li>
            <li><a href="#transcript" className={linkClass}>Read the transcript</a></li>
          </ul>
        </section>

        <section className="mt-12" aria-labelledby="transcript">
          <h2 id="transcript" className="scroll-mt-24 text-2xl font-semibold">Transcript</h2>
          <ol className="mt-5 space-y-5">
            {transcript.map(([time, text]) => (
              <li key={time} className="flex flex-col gap-1 leading-7 sm:flex-row sm:gap-5">
                <span className="shrink-0 font-semibold tabular-nums">{time}</span>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-12 border-t pt-6 leading-7">
          <p>Automated findings and reading-order predictions support manual testing; they do not certify accessibility conformance.</p>
          <p className="mt-3">
            The earlier recording of version 1.0.0 is still available:{" "}
            <a href={`${mediaPath}/walkthrough-1.0.0.mp4`} download className={linkClass}>version 1.0.0 video (MP4, 8 MB)</a>.
          </p>
          <p className="mt-3">
            Read the <Link href="/android/privacy" className={linkClass}>Android app privacy policy</Link>{" "}
            or <Link href="/contact" className={linkClass}>contact Accessibility.build</Link>.
          </p>
        </div>
      </article>
    </div>
    </>
  )
}
