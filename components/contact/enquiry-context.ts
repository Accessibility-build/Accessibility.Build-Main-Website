/**
 * What a visitor had selected when they followed a link to /contact.
 *
 * Service pages link to /contact?service=audit&package=product-audit, PDF
 * remediation adds &band=structured-page and the credits page sends
 * ?plan=enterprise. This module turns those values into one checked object that
 * both contact forms, the saved lead and the owner's email all read, so the
 * selection is never dropped on the way.
 *
 * Only known values survive. A query string is typed by anyone, so an unknown
 * package or service is ignored instead of being shown back to the sender.
 *
 * No imports from lib/service-pricing here: the package names are looked up on
 * the server (components/contact/enquiry-names.ts) and handed in, which keeps
 * the pricing data out of the browser bundle.
 */

/**
 * The one-click reasons on the quick message form, in plain language. "general"
 * is the default so the field never blocks a submit.
 */
export const contactReasons = [
  ["general", "General question"],
  ["project", "Project or audit enquiry"],
  ["tool-support", "Tool support"],
  ["accessibility-feedback", "Accessibility barrier"],
  ["privacy-billing", "Privacy or billing"],
] as const

export type ContactReason = (typeof contactReasons)[number][0]

/** Older and looser ?topic= values, mapped to a reason. */
export const reasonAliases: Record<string, ContactReason> = {
  support: "tool-support",
  tool: "tool-support",
  billing: "privacy-billing",
  account: "privacy-billing",
  privacy: "privacy-billing",
  accessibility: "accessibility-feedback",
  correction: "general",
  editorial: "general",
  partnership: "general",
  media: "general",
  speaking: "general",
  general: "general",
  project: "project",
  audit: "project",
}

export function reasonLabel(reason: string): string {
  return contactReasons.find(([value]) => value === reason)?.[1] ?? contactReasons[0][1]
}

/** Which reason to preselect for someone arriving with a selection in the link. */
export function initialReason(context: EnquiryContext): ContactReason {
  if (context.topic) {
    const exact = contactReasons.find(([value]) => value === context.topic)?.[0]
    if (exact) return exact
    if (reasonAliases[context.topic]) return reasonAliases[context.topic]
  }
  if (isProjectEnquiry(context)) return "project"
  // Custom credit volumes are bought by invoice, which is a billing conversation.
  if (context.plan) return "privacy-billing"
  return "general"
}

export const serviceOptions = [
  ["accessibility-audit", "Accessibility audit"],
  ["remediation", "Remediation support"],
  ["website-development", "Accessible website development"],
  ["pdf-remediation", "PDF remediation"],
  ["design-review", "Design review"],
  ["user-testing", "Accessibility user testing"],
  ["training", "Accessibility training"],
  ["documentation", "Compliance documentation"],
  ["general", "General accessibility enquiry"],
] as const

export type ServiceKey = (typeof serviceOptions)[number][0]

/** Every spelling a link on the site uses for a service, mapped to its key. */
export const serviceAliases: Record<string, ServiceKey> = {
  audit: "accessibility-audit",
  audits: "accessibility-audit",
  "accessibility-audits": "accessibility-audit",
  "accessibility-audit": "accessibility-audit",
  remediation: "remediation",
  "remediation-support": "remediation",
  "website-development": "website-development",
  "accessible-website-development": "website-development",
  pdf: "pdf-remediation",
  "pdf-remediation": "pdf-remediation",
  "pdf-accessibility-remediation": "pdf-remediation",
  "design-review": "design-review",
  "design-reviews": "design-review",
  "user-testing": "user-testing",
  training: "training",
  "accessibility-training": "training",
  documentation: "documentation",
  "compliance-documentation": "documentation",
  general: "general",
}

/** Plans the credits page can send someone here for. */
export const planLabels: Record<string, string> = {
  enterprise: "Enterprise credits (custom volume)",
}

/** Slug to display name, for service packages and PDF page bands. */
export type EnquiryNames = {
  packages: Record<string, string>
  bands: Record<string, string>
}

export type EnquiryContext = {
  service?: ServiceKey
  package?: string
  band?: string
  plan?: string
  /** A contact reason asked for with ?topic=, already lower-cased. */
  topic?: string
}

export const emptyEnquiryNames: EnquiryNames = { packages: {}, bands: {} }

const clean = (value: string | null | undefined) => (value ?? "").trim().toLowerCase().slice(0, 80)

export function serviceLabel(key: string | undefined): string | null {
  return serviceOptions.find(([value]) => value === key)?.[1] ?? null
}

/** Checks raw values (from a query string or a request body) against what the site sells. */
export function resolveEnquiryContext(
  raw: { service?: string | null; package?: string | null; band?: string | null; plan?: string | null; topic?: string | null },
  names: EnquiryNames,
): EnquiryContext {
  const context: EnquiryContext = {}

  const service = serviceAliases[clean(raw.service)]
  if (service) context.service = service

  const packageSlug = clean(raw.package)
  if (packageSlug && names.packages[packageSlug]) context.package = packageSlug

  const band = clean(raw.band)
  if (band && names.bands[band]) {
    context.band = band
    // Page bands only exist for PDF remediation.
    context.service = context.service ?? "pdf-remediation"
  }

  const plan = clean(raw.plan)
  if (plan && planLabels[plan]) context.plan = plan

  const topic = clean(raw.topic)
  if (topic) context.topic = topic

  return context
}

export function readEnquiryContext(search: string, names: EnquiryNames): EnquiryContext {
  const params = new URLSearchParams(search)
  return resolveEnquiryContext(
    {
      service: params.get("service"),
      package: params.get("package"),
      band: params.get("band"),
      plan: params.get("plan"),
      topic: params.get("topic"),
    },
    names,
  )
}

/** True when the visitor arrived with a service, package or page band in mind. */
export function isProjectEnquiry(context: EnquiryContext): boolean {
  return Boolean(context.service || context.package || context.band)
}

export function hasEnquirySelection(context: EnquiryContext): boolean {
  return isProjectEnquiry(context) || Boolean(context.plan)
}

/**
 * The line shown to the sender and saved with the lead, for example
 * "Product Audit (Accessibility audit)". Null when nothing was selected.
 */
export function describeEnquiry(context: EnquiryContext, names: EnquiryNames): string | null {
  const service = serviceLabel(context.service)
  const selected = context.package
    ? names.packages[context.package]
    : context.band
      ? `${names.bands[context.band]} band`
      : null

  const parts: string[] = []
  if (selected && service) parts.push(`${selected} (${service})`)
  else if (selected) parts.push(selected)
  else if (service) parts.push(service)
  if (context.plan) parts.push(planLabels[context.plan])

  return parts.length ? parts.join(", ") : null
}

/** PDF remediation is quoted from the files, and the form has no upload. */
export function needsFiles(context: EnquiryContext): boolean {
  return context.service === "pdf-remediation" || Boolean(context.band)
}

export const sendFilesHint =
  "There is no upload on this form. Once you have sent it, reply to my email with the files or a share link."
