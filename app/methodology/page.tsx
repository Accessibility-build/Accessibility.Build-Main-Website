import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import Link from "next/link"
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  FileOutput,
  Keyboard,
  Repeat2,
  ScanSearch,
  TriangleAlert,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { createMetadata } from "@/lib/metadata"
import { company, founderCertifications } from "@/lib/company"
import { sampleAuditReport, severityMeta, severityOrder } from "@/lib/sample-audit-report"
import { servicePricing } from "@/lib/service-pricing"

export const metadata = createMetadata({
  title: "Accessibility Audit Methodology",
  path: "/methodology",
  description:
    "How Accessibility.build scopes, tests, documents, prioritizes, and retests web accessibility engagements using manual, assistive-technology, and automated evaluation.",
  keywords: [
    "accessibility audit methodology",
    "manual WCAG testing process",
    "screen reader audit methodology",
    "Accessibility.build methodology",
  ],
  authors: [{ name: company.legalOperator, url: company.founderWebsite }],
})

const workflow = [
  {
    icon: ClipboardCheck,
    step: "01",
    title: "Scope and success conditions",
    text: "Define the product, page or workflow sample, target standard, conformance level, supported platforms, account states, exclusions, deliverables, and retest terms.",
  },
  {
    icon: ScanSearch,
    step: "02",
    title: "Automated and structural review",
    text: "Use automated rules and code inspection to identify efficiently detectable issues, then validate findings before reporting them.",
  },
  {
    icon: Keyboard,
    step: "03",
    title: "Manual interaction testing",
    text: "Test keyboard operation, focus, forms, errors, semantics, zoom, reflow, contrast, pointer interactions, media, dynamic updates, and relevant screen-reader behavior.",
  },
  {
    icon: FileOutput,
    step: "04",
    title: "Evidence and reporting",
    text: "Document reproducible steps, expected and actual behavior, user impact, relevant WCAG mapping, severity, screenshots or code context, and remediation direction.",
  },
  {
    icon: Repeat2,
    step: "05",
    title: "Remediation and retest",
    text: "Support implementation as agreed, retest the original failure against the defined environment, and distinguish fixed, partially fixed, not fixed, and not retested outcomes.",
  },
]

const deliverables = [
  "executive summary with scope, limitations, risk themes, and recommended priorities",
  "issue register with reproducible evidence and WCAG references",
  "severity and user-impact classification",
  "browser and assistive-technology matrix used for the engagement",
  "remediation guidance appropriate to the agreed package",
  "retest status when retesting is included",
]

// Everything below this line restates what the site already publishes, read
// from the same data files so it cannot drift: the screen readers named on the
// service pages, the environments and finding structure of the sample report
// (lib/sample-audit-report.ts) and the retest terms of the audit packages
// (lib/service-pricing.ts). Add a claim here only once it is true elsewhere.

/** Screen readers named on /contact, /about and the service packages. */
const screenReaders = ["NVDA", "JAWS", "VoiceOver", "TalkBack"]

/** What a finding carries, in the order the sample report shows it. */
const findingFields = [
  ["Where it happens", "The page or step, and the specific element or component at fault."],
  ["How to reproduce it", "Numbered steps a developer can follow exactly."],
  ["Actual and expected result", "What happens now, and what should happen instead."],
  ["User impact", "Who is affected, and how much it gets in their way."],
  ["WCAG mapping", "Each success criterion involved, with its level. Failing a Level A criterion means Level A is not met."],
  ["Evidence", "An annotated screenshot, with each mark explained in text."],
  ["Suggested resolution", "What to change, with a before and after code example where it makes the fix unambiguous."],
  ["Status", "Open at delivery, then updated at retest."],
]

const auditTiers = servicePricing.audits.tiers.map((tier) => ({
  name: tier.name,
  environments: tier.scope.find((item) => /environment/i.test(item)) ?? null,
  retest: tier.deliverables.find((item) => /retest|verification/i.test(item)) ?? null,
}))

export default function MethodologyPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Audit Methodology", url: "https://accessibility.build/methodology" }]} />
    <div className="bg-background">
      <section className="border-b bg-slate-950 text-white">
        <div className="container-wide py-16 lg:py-24">
          <p className="text-sm font-semibold uppercase text-teal-300">Professional practice</p>
          <h1 className="mt-3 max-w-5xl break-words text-4xl font-semibold leading-tight [overflow-wrap:anywhere] sm:text-6xl">Accessibility audit methodology</h1>
          <p className="mt-6 max-w-3xl text-xl leading-8 text-slate-300">
            A transparent process for turning accessibility requirements into reproducible findings, practical fixes, and accountable retest outcomes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/sample-audit-report">Read the sample audit report</Link>
            </Button>
            <Button asChild variant="outline" className="border-slate-600 bg-transparent text-white hover:bg-slate-900 hover:text-white">
              <Link href="/services/accessibility-audits">View audit packages</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-wide py-16 lg:py-20" aria-labelledby="workflow-heading">
        <div className="max-w-3xl">
          <h2 id="workflow-heading" className="text-4xl font-semibold">How an engagement works</h2>
          <p className="mt-4 text-lg leading-7 text-muted-foreground">
            The exact sample and technology matrix vary by product and package. They are agreed in writing rather than implied by a generic “full compliance” promise.
          </p>
        </div>
        <ol className="mt-12 space-y-0 border-t">
          {workflow.map(({ icon: Icon, step, title, text }) => (
            <li key={step} className="grid gap-4 border-b py-8 md:grid-cols-[4rem_1fr_2fr] md:items-start">
              <span className="text-sm font-semibold text-primary">{step}</span>
              <div className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <h3 className="font-semibold">{title}</h3>
              </div>
              <p className="leading-7 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t" aria-labelledby="environments-heading">
        <div className="container-wide grid grid-cols-1 gap-12 py-16 lg:grid-cols-2 lg:py-20">
          <div className="min-w-0">
            <h2 id="environments-heading" className="text-3xl font-semibold">Assistive technology and test environments</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Manual testing is done with a keyboard and with screen readers. The screen readers used across the published packages are {screenReaders.slice(0, -1).join(", ")} and {screenReaders[screenReaders.length - 1]}. TalkBack and VoiceOver cover mobile testing where a package includes it.
            </p>
            <p className="mt-4 leading-7 text-muted-foreground">
              The exact browser and screen reader pairs are agreed in writing before testing and listed in the report. How many are covered depends on the package:
            </p>
            <ul className="mt-4 space-y-2 leading-7 text-muted-foreground">
              {auditTiers.filter((tier) => tier.environments).map((tier) => (
                <li key={tier.name}>
                  <span className="font-semibold text-foreground">{tier.name}:</span> {tier.environments?.toLowerCase()}
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0 border bg-slate-50 p-8 dark:bg-slate-950">
            <h3 className="text-xl font-semibold">How an environment is recorded</h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              These are the environments listed in the{" "}
              <Link href="/sample-audit-report" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
                sample audit report
              </Link>
              , which describes a fictional product. A real report names the versions used for that engagement in the same way.
            </p>
            <ul className="mt-5 space-y-3 text-sm leading-6">
              {sampleAuditReport.environments.map((environment) => (
                <li key={environment} className="border-l-2 border-primary pl-3">{environment}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t" aria-labelledby="finding-heading">
        <div className="container-wide py-16 lg:py-20">
          <div className="max-w-3xl">
            <h2 id="finding-heading" className="text-3xl font-semibold">What every finding records</h2>
            <p className="mt-4 text-lg leading-7 text-muted-foreground">
              I write each finding so a developer can reproduce it without asking a follow-up question. A finding with no reproduction steps is a complaint, not a defect report.
            </p>
          </div>
          <dl className="mt-10 grid grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-2">
            {findingFields.map(([term, detail]) => (
              <div key={term} className="min-w-0 border-t pt-4">
                <dt className="font-semibold">{term}</dt>
                <dd className="mt-1 leading-7 text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-14 text-2xl font-semibold">Severity scale</h3>
          <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">
            Severity describes the effect on a disabled person trying to finish a task. It is separate from the WCAG level of the criterion involved.
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="Severity scale used in audit reports"
            className="relative mt-6 overflow-x-auto border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
              <caption className="sr-only">Severity scale used in audit reports</caption>
              <thead className="bg-muted/50">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Severity</th>
                  <th scope="col" className="px-5 py-3 font-semibold">What it means</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Suggested timing</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {severityOrder.map((severity) => (
                  <tr key={severity}>
                    <th scope="row" className="px-5 py-4 font-semibold">{severity}</th>
                    <td className="px-5 py-4 text-muted-foreground">{severityMeta[severity].blurb}</td>
                    <td className="px-5 py-4 text-muted-foreground">{severityMeta[severity].sla}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-t" aria-labelledby="report-structure-heading">
        <div className="container-wide grid grid-cols-1 gap-12 py-16 lg:grid-cols-2 lg:py-20">
          <div className="min-w-0">
            <h2 id="report-structure-heading" className="text-3xl font-semibold">How the report is laid out</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              The sample report follows the structure of a real one. The delivery format (spreadsheet, PDF report or private web report) is agreed before work begins.
            </p>
            <ol className="mt-6 space-y-3 leading-7 text-muted-foreground">
              <li><span className="font-semibold text-foreground">Report header:</span> product, version, issue date, target standard and the named auditor.</li>
              <li><span className="font-semibold text-foreground">Scope:</span> the pages, states and flows that were tested.</li>
              <li><span className="font-semibold text-foreground">Test environments:</span> the browsers, assistive technology and settings used.</li>
              <li><span className="font-semibold text-foreground">Limitations:</span> what the sample does not cover, and why a sample alone cannot support a conformance claim.</li>
              <li><span className="font-semibold text-foreground">Findings:</span> counted by severity, WCAG level and principle, then listed one by one.</li>
            </ol>
            <Button asChild variant="outline" className="mt-8">
              <Link href="/sample-audit-report">Open the sample audit report</Link>
            </Button>
          </div>
          <div className="min-w-0">
            <h2 className="text-3xl font-semibold">Retesting</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              A retest checks the original failure again in the environment where it was found. Each finding is then marked fixed, partially fixed, not fixed or not retested. The audit packages include:
            </p>
            <ul className="mt-6 space-y-3 leading-7 text-muted-foreground">
              {auditTiers.filter((tier) => tier.retest).map((tier) => (
                <li key={tier.name}>
                  <span className="font-semibold text-foreground">{tier.name}:</span> {tier.retest?.toLowerCase()}
                </li>
              ))}
            </ul>
            <p className="mt-4 leading-7 text-muted-foreground">
              Where another service includes a retest, the package on its{" "}
              <Link href="/services" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
                service page
              </Link>{" "}
              says so.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="container-wide grid gap-12 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <Bot className="h-7 w-7 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-3xl font-semibold">Automation and AI</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Automated rules are useful for speed and repeatability. AI may help organize information or draft explanations. Neither replaces manual interaction testing, user-impact analysis, or professional judgment.
            </p>
            <p className="mt-4 leading-7 text-muted-foreground">
              Potential automated findings are validated before they are represented as confirmed issues. Tool output alone is not described as certification or proof of legal compliance.
            </p>
          </div>
          <div>
            <TriangleAlert className="h-7 w-7 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-3xl font-semibold">What an audit does not guarantee</h2>
            <ul className="mt-5 space-y-3 leading-7 text-muted-foreground">
              <li>It does not guarantee that every possible barrier has been found outside the agreed sample.</li>
              <li>It is not legal advice and does not replace advice from qualified counsel.</li>
              <li>It represents the tested version, environment, standard, and date.</li>
              <li>It does not prevent future regressions after product or content changes.</li>
              <li>A conformance statement requires appropriate scope and evidence, not merely an issue count.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="container-wide grid gap-12 py-16 lg:grid-cols-2 lg:py-20">
        <div>
          <CheckCircle2 className="h-7 w-7 text-primary" aria-hidden="true" />
          <h2 className="mt-4 text-3xl font-semibold">Typical deliverables</h2>
          <ul className="mt-6 space-y-3 leading-7 text-muted-foreground">
            {deliverables.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <div className="border bg-slate-50 p-8 dark:bg-slate-950">
          <h2 className="text-2xl font-semibold">Standards and test coverage</h2>
          <p className="mt-4 leading-7 text-muted-foreground">
            WCAG 2.2 Level A and AA are the common technical baseline. Section 508, EN 301 549, and jurisdiction-specific expectations may be mapped when included in scope. Screen-reader and browser combinations are selected for the audience and product rather than promising every possible combination.
          </p>
          <p className="mt-4 leading-7 text-muted-foreground">
            The named practitioner responsible for delivery is{" "}
            <Link href="/authors/khushwant-parihar" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
              {company.legalOperator}
            </Link>
            . Certifications:{" "}
            {new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(
              founderCertifications.map((credential) => `${credential.name} (${credential.issuerShort ?? credential.issuer})`),
            )}
            . Specialist participation, if required, is disclosed during scoping.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/services/accessibility-audits">View audit packages</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/contact?service=audit">Discuss scope</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/sample-audit-report">Sample audit report</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
    </>
  )
}
