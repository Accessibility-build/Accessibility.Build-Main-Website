"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { EAA_PRODUCTS, EAA_SERVICES, type EaaCategoryId, type EaaMicroAnswer } from "@/lib/law-finder/eaa"
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Scale,
  ShieldCheck,
} from "lucide-react"

/**
 * EAA Scope Checker: a guided questionnaire that tells a business whether the
 * European Accessibility Act (Directive (EU) 2019/882) is likely to apply to
 * it. The questions follow the Directive in this order:
 *
 * 1. Products, Article 2(1). Covered when they are placed on the EU market,
 *    whoever buys them. There is no consumer test for products.
 * 2. Consumers. Article 2(2) covers the listed services only when they are
 *    provided to consumers (Article 3(22)).
 * 3. Services, Article 2(2).
 * 4. Microenterprise, Article 3(23): fewer than 10 persons AND an annual
 *    turnover OR an annual balance sheet total of no more than EUR 2 million.
 *    Article 4(5) exempts microenterprises providing services. It does not
 *    exempt products.
 *
 * The product and service lists are the ones the Accessibility Law Finder
 * uses (lib/law-finder/eaa.ts), so the two tools cannot drift apart.
 *
 * Educational guidance only, not legal advice. The wording of the results is
 * deliberately "likely / unlikely" because scope edge cases are for counsel.
 */

type Step = "products" | "consumers" | "services" | "micro" | "result"

type ResultKind =
  | "in-scope"
  | "micro-unsure"
  | "micro-exempt"
  | "out-of-scope-nexus"
  | "out-of-scope-category"

const STEPS: Step[] = ["products", "consumers", "services", "micro", "result"]

interface Answers {
  products: EaaCategoryId[]
  euConsumers: "yes" | "no" | null
  services: EaaCategoryId[]
  micro: EaaMicroAnswer | null
}

/**
 * The decision, kept apart from the markup so every path can be read here.
 * A ticked product is in scope on its own (Article 2(1)). A ticked service
 * counts only when it is provided to consumers in the EU (Article 2(2)), and
 * only then does the microenterprise answer matter (Article 4(5)).
 */
function decide({ products, euConsumers, services, micro }: Answers) {
  const hasProducts = products.length > 0
  const hasServices = euConsumers === "yes" && services.length > 0
  let kind: ResultKind
  if (hasProducts) kind = "in-scope"
  else if (euConsumers !== "yes") kind = "out-of-scope-nexus"
  else if (!hasServices) kind = "out-of-scope-category"
  else if (micro === "yes") kind = "micro-exempt"
  else if (micro === "no") kind = "in-scope"
  else kind = "micro-unsure"
  return { kind, hasProducts, hasServices }
}

const OPTION_CLASS =
  "flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-4 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 dark:has-[:checked]:bg-blue-950/30"
const HEADING_CLASS = "text-xl font-bold text-slate-900 dark:text-white mb-2 outline-none"
const RESULT_HEADING_CLASS = "text-2xl font-bold text-slate-900 dark:text-white outline-none"
const HINT_CLASS = "text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed"
const BACK_CLASS =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 px-5 py-2.5 font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
const NEXT_CLASS =
  "inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
const BODY_CLASS = "text-slate-600 dark:text-slate-400 leading-relaxed"
const LINK_CLASS = "text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"

export default function EaaScopeChecker() {
  const [step, setStep] = useState<Step>("products")
  const [products, setProducts] = useState<EaaCategoryId[]>([])
  const [noProducts, setNoProducts] = useState(false)
  const [euConsumers, setEuConsumers] = useState<"yes" | "no" | null>(null)
  const [services, setServices] = useState<EaaCategoryId[]>([])
  const [noServices, setNoServices] = useState(false)
  const [micro, setMicro] = useState<EaaMicroAnswer | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const focusHeading = () => {
    // Move focus to the step heading so keyboard and screen reader users land
    // at the start of the new step instead of on a button that just vanished.
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  const goTo = (next: Step) => {
    setStep(next)
    focusHeading()
  }

  const toggle = (list: EaaCategoryId[], id: EaaCategoryId) =>
    list.includes(id) ? list.filter((c) => c !== id) : [...list, id]

  const toggleProduct = (id: EaaCategoryId) => {
    setNoProducts(false)
    setProducts((prev) => toggle(prev, id))
  }

  const toggleService = (id: EaaCategoryId) => {
    setNoServices(false)
    setServices((prev) => toggle(prev, id))
  }

  const reset = () => {
    setProducts([])
    setNoProducts(false)
    setEuConsumers(null)
    setServices([])
    setNoServices(false)
    setMicro(null)
    goTo("products")
  }

  const { kind: result, hasProducts, hasServices } = decide({ products, euConsumers, services, micro })

  // The Annex V information (the accessibility statement) is a service
  // provider duty, so it is suggested only when the service rules can apply.
  const serviceRulesCanApply = hasServices && micro !== "yes"

  const stepNumber = STEPS.indexOf(step) + 1

  return (
    <Card className="border-slate-200 dark:border-slate-700">
      <CardContent className="p-6 sm:p-8">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4" aria-hidden="true">
          Step {stepNumber} of {STEPS.length}
        </p>

        {step === "products" && (
          <section aria-labelledby="scope-step-heading">
            <h2 id="scope-step-heading" ref={headingRef} tabIndex={-1} className={HEADING_CLASS}>
              Do you make, import or distribute any of these products for the EU market?
            </h2>
            <p className={HINT_CLASS}>
              Select everything that applies. These are the products the Directive names. They
              are covered when they are placed on the EU market after 28 June 2025, whoever buys
              them, so tick them even if you sell only to businesses.
            </p>
            <fieldset>
              <legend className="sr-only">
                Products you make, import or distribute for the EU market
              </legend>
              <div className="space-y-3">
                {EAA_PRODUCTS.map((cat) => (
                  <label key={cat.id} className={OPTION_CLASS}>
                    <input
                      type="checkbox"
                      checked={products.includes(cat.id)}
                      onChange={() => toggleProduct(cat.id)}
                      className="mt-1 h-4 w-4"
                    />
                    <span>
                      <span className="block text-slate-800 dark:text-slate-200">{cat.label}</span>
                      <span className="block text-sm text-slate-500 dark:text-slate-400">
                        {cat.detail}
                      </span>
                    </span>
                  </label>
                ))}
                <label className={OPTION_CLASS}>
                  <input
                    type="checkbox"
                    checked={noProducts}
                    onChange={() => {
                      setProducts([])
                      setNoProducts(!noProducts)
                    }}
                    className="mt-1 h-4 w-4"
                  />
                  <span className="text-slate-800 dark:text-slate-200">None of these products</span>
                </label>
              </div>
            </fieldset>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                disabled={products.length === 0 && !noProducts}
                onClick={() => goTo("consumers")}
                className={NEXT_CLASS}
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {step === "consumers" && (
          <section aria-labelledby="scope-step-heading">
            <h2 id="scope-step-heading" ref={headingRef} tabIndex={-1} className={HEADING_CLASS}>
              Do you provide services to consumers in the EU?
            </h2>
            <p className={HINT_CLASS}>
              A consumer is a person who buys or uses a service outside their trade, business,
              craft or profession. Selling online to consumers located in an EU member state
              counts, wherever your company is established. For services, business-to-business
              sales alone do not count: the Directive covers the services it lists only when they
              are provided to consumers. Ireland is in the EU; Great Britain is not, but GB
              companies selling into the EU are caught.
            </p>
            <fieldset>
              <legend className="sr-only">Do you provide services to consumers in the EU?</legend>
              <div className="space-y-3">
                {[
                  { value: "yes" as const, label: "Yes, we serve consumers in the EU" },
                  {
                    value: "no" as const,
                    label: "No, we serve only businesses or public bodies, or nobody in the EU",
                  },
                ].map((option) => (
                  <label key={option.value} className={OPTION_CLASS}>
                    <input
                      type="radio"
                      name="eu-consumers"
                      value={option.value}
                      checked={euConsumers === option.value}
                      onChange={() => setEuConsumers(option.value)}
                      className="mt-1 h-4 w-4"
                    />
                    <span className="text-slate-800 dark:text-slate-200">{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => goTo("products")} className={BACK_CLASS}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                disabled={euConsumers === null}
                onClick={() => goTo(euConsumers === "no" ? "result" : "services")}
                className={NEXT_CLASS}
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {step === "services" && (
          <section aria-labelledby="scope-step-heading">
            <h2 id="scope-step-heading" ref={headingRef} tabIndex={-1} className={HEADING_CLASS}>
              Which of these services do you provide to consumers in the EU?
            </h2>
            <p className={HINT_CLASS}>
              Select everything that applies. These are the services the Directive names.
              E-commerce is the broadest: an ordinary online shop selling to consumers is in it.
            </p>
            <fieldset>
              <legend className="sr-only">Services you provide to consumers in the EU</legend>
              <div className="space-y-3">
                {EAA_SERVICES.map((cat) => (
                  <label key={cat.id} className={OPTION_CLASS}>
                    <input
                      type="checkbox"
                      checked={services.includes(cat.id)}
                      onChange={() => toggleService(cat.id)}
                      className="mt-1 h-4 w-4"
                    />
                    <span>
                      <span className="block text-slate-800 dark:text-slate-200">{cat.label}</span>
                      <span className="block text-sm text-slate-500 dark:text-slate-400">
                        {cat.detail}
                      </span>
                    </span>
                  </label>
                ))}
                <label className={OPTION_CLASS}>
                  <input
                    type="checkbox"
                    checked={noServices}
                    onChange={() => {
                      setServices([])
                      setNoServices(!noServices)
                    }}
                    className="mt-1 h-4 w-4"
                  />
                  <span className="text-slate-800 dark:text-slate-200">None of these</span>
                </label>
              </div>
            </fieldset>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => goTo("consumers")} className={BACK_CLASS}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                disabled={services.length === 0 && !noServices}
                onClick={() => goTo(noServices ? "result" : "micro")}
                className={NEXT_CLASS}
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {step === "micro" && (
          <section aria-labelledby="scope-step-heading">
            <h2 id="scope-step-heading" ref={headingRef} tabIndex={-1} className={HEADING_CLASS}>
              Are you a microenterprise?
            </h2>
            <p className={HINT_CLASS}>
              Under the Directive a microenterprise employs fewer than 10 persons AND has either
              an annual turnover of no more than 2 million euro or an annual balance sheet total
              of no more than 2 million euro. Meeting one of the two money limits is enough. The
              exemption is for services only.
            </p>
            <fieldset>
              <legend className="sr-only">Are you a microenterprise?</legend>
              <div className="space-y-3">
                {[
                  {
                    value: "yes" as const,
                    label:
                      "Yes: fewer than 10 persons, and a turnover or a balance sheet total of no more than 2 million euro",
                  },
                  {
                    value: "no" as const,
                    label:
                      "No: 10 or more persons, or both turnover and balance sheet total above 2 million euro",
                  },
                  { value: "unsure" as const, label: "Not sure" },
                ].map((option) => (
                  <label key={option.value} className={OPTION_CLASS}>
                    <input
                      type="radio"
                      name="microenterprise"
                      value={option.value}
                      checked={micro === option.value}
                      onChange={() => setMicro(option.value)}
                      className="mt-1 h-4 w-4"
                    />
                    <span className="text-slate-800 dark:text-slate-200">{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => goTo("services")} className={BACK_CLASS}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                disabled={micro === null}
                onClick={() => goTo("result")}
                className={NEXT_CLASS}
              >
                See my result
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {step === "result" && (
          <section aria-labelledby="scope-step-heading">
            <div role="status">
              {(result === "in-scope" || result === "micro-unsure") && (
                <div>
                  <div className="flex items-start gap-3 mb-4">
                    <Scale className="h-8 w-8 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <h2
                      id="scope-step-heading"
                      ref={headingRef}
                      tabIndex={-1}
                      className={RESULT_HEADING_CLASS}
                    >
                      {result === "in-scope"
                        ? "The EAA likely applies to you"
                        : "The EAA may apply to you: check whether you are a microenterprise"}
                    </h2>
                  </div>
                  {hasProducts && (
                    <>
                      <p className={`${BODY_CLASS} mb-4`}>
                        You make, import or distribute a product that Article 2(1) of the
                        Directive lists, for the EU market. The Act covers those products when
                        they are placed on the EU market after 28 June 2025, whoever buys them, so
                        selling only to businesses does not take you out of scope.
                      </p>
                      <p className={`${BODY_CLASS} mb-4`}>
                        Being a microenterprise does not take a product out of scope either: the
                        exemption in Article 4(5) is for microenterprises providing services. A
                        microenterprise dealing with products gets lighter paperwork instead. If
                        it relies on the fundamental alteration or disproportionate burden rule in
                        Article 14, it does not have to document that assessment, though it must
                        give the market surveillance authority the relevant facts on request
                        (Article 14(4)), and it does not have to tell the authority that it is
                        relying on the rule (Article 14(8)).
                      </p>
                      {hasServices && micro === "no" && (
                        <p className={`${BODY_CLASS} mb-4`}>
                          You also provide a service that Article 2(2) lists to consumers in the
                          EU, and you are not a microenterprise, so the service requirements apply
                          to you as well.
                        </p>
                      )}
                      {hasServices && micro === "yes" && (
                        <p className={`${BODY_CLASS} mb-4`}>
                          For the services you provide to consumers, Article 4(5) exempts you as a
                          microenterprise from the service requirements. That exemption does not
                          reach your products.
                        </p>
                      )}
                      {hasServices && micro === "unsure" && (
                        <p className={`${BODY_CLASS} mb-4`}>
                          You also provide a service that Article 2(2) lists to consumers in the
                          EU. Article 4(5) exempts microenterprises providing services, so until
                          you have checked your size, assume the service requirements apply to you
                          as well.
                        </p>
                      )}
                    </>
                  )}
                  {!hasProducts && result === "in-scope" && (
                    <p className={`${BODY_CLASS} mb-4`}>
                      You provide a service that Article 2(2) of the Directive lists to consumers
                      in the EU, and you are not a microenterprise.
                    </p>
                  )}
                  {result === "micro-unsure" && (
                    <p className={`${BODY_CLASS} mb-4`}>
                      You provide a service that Article 2(2) of the Directive lists to consumers
                      in the EU, but you are not sure you are a microenterprise, and Article 4(5)
                      exempts microenterprises providing services. A microenterprise employs fewer
                      than 10 persons and has an annual turnover or an annual balance sheet total
                      of no more than 2 million euro (Article 3(23)). Assume the Act applies until
                      you have checked.
                    </p>
                  )}
                  <p className={`${BODY_CLASS} mb-4`}>
                    The accessibility requirements have applied since 28 June 2025. The practical
                    route to conformity is EN 301 549, which incorporates WCAG at Level AA for web
                    content and apps.
                  </p>
                  <ul className="space-y-2 text-slate-600 dark:text-slate-400 mb-6 list-disc pl-5">
                    <li>
                      Establish where you stand with an audit against WCAG 2.2 AA:{" "}
                      <Link href="/services/accessibility-audits" className={LINK_CLASS}>
                        fixed-price audits from $950
                      </Link>{" "}
                      or see a{" "}
                      <Link href="/sample-audit-report" className={LINK_CLASS}>
                        sample report
                      </Link>
                      .
                    </li>
                    <li>
                      Understand the standard:{" "}
                      <Link href="/compliance/en-301-549" className={LINK_CLASS}>
                        EN 301 549 explained
                      </Link>{" "}
                      and the{" "}
                      <Link href="/checklists/wcag-2-2" className={LINK_CLASS}>
                        WCAG 2.2 checklist
                      </Link>
                      .
                    </li>
                    <li>
                      Selling in Ireland? Enforcement there is criminal:{" "}
                      <Link href="/compliance/eaa-ireland" className={LINK_CLASS}>
                        the EAA in Ireland
                      </Link>
                      .
                    </li>
                    {serviceRulesCanApply && (
                      <li>
                        Publish the required accessibility information:{" "}
                        <Link href="/guides/how-to-write-an-accessibility-statement" className={LINK_CLASS}>
                          how to write an accessibility statement
                        </Link>
                        .
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {result === "micro-exempt" && (
                <div>
                  <div className="flex items-start gap-3 mb-4">
                    <Building2 className="h-8 w-8 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <h2
                      id="scope-step-heading"
                      ref={headingRef}
                      tabIndex={-1}
                      className={RESULT_HEADING_CLASS}
                    >
                      Likely exempt as a service-provider microenterprise
                    </h2>
                  </div>
                  <p className={`${BODY_CLASS} mb-4`}>
                    Article 4(5) of the Directive exempts microenterprises providing services from
                    the EAA service requirements. A microenterprise employs fewer than 10 persons
                    and has an annual turnover or an annual balance sheet total of no more than 2
                    million euro (Article 3(23)). Two cautions before you close the tab. Keep the
                    figures that show you qualify: you stop being a microenterprise once you
                    employ 10 or more persons, or once both your annual turnover and your annual
                    balance sheet total are above 2 million euro. And the exemption is for
                    services only: if you start to make, import or distribute one of the products
                    the Directive lists, the product rules apply to you whatever your size.
                  </p>
                  <p className={`${BODY_CLASS} mb-6`}>
                    Accessibility also remains a market advantage and, in the UK, the Equality Act
                    duty applies regardless of size:{" "}
                    <Link href="/compliance/uk" className={LINK_CLASS}>
                      UK web accessibility law
                    </Link>
                    . A light-touch check with our{" "}
                    <Link href="/tools/url-accessibility-auditor" className={LINK_CLASS}>
                      free page auditor
                    </Link>{" "}
                    costs nothing.
                  </p>
                </div>
              )}

              {result === "out-of-scope-nexus" && (
                <div>
                  <div className="flex items-start gap-3 mb-4">
                    <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <h2
                      id="scope-step-heading"
                      ref={headingRef}
                      tabIndex={-1}
                      className={RESULT_HEADING_CLASS}
                    >
                      The EAA likely does not apply to you today
                    </h2>
                  </div>
                  <p className={`${BODY_CLASS} mb-4`}>
                    On your answers you place none of the listed products on the EU market and
                    provide no services to consumers in the EU. The Directive covers the products
                    it lists when they are placed on the EU market, and the services it lists when
                    they are provided to consumers there. Two things can change that quickly:
                    starting to sell to EU consumers (a single EU-facing checkout can do it), and
                    other laws that apply where you do operate, such as the UK Equality Act or the
                    ADA in the United States.
                  </p>
                  <p className={`${BODY_CLASS} mb-6`}>
                    See{" "}
                    <Link href="/compliance/uk" className={LINK_CLASS}>
                      UK law
                    </Link>
                    ,{" "}
                    <Link href="/compliance/ada" className={LINK_CLASS}>
                      ADA compliance
                    </Link>
                    , or the full{" "}
                    <Link href="/research/accessibility-laws" className={LINK_CLASS}>
                      global laws tracker
                    </Link>
                    .
                  </p>
                </div>
              )}

              {result === "out-of-scope-category" && (
                <div>
                  <div className="flex items-start gap-3 mb-4">
                    <HelpCircle className="h-8 w-8 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <h2
                      id="scope-step-heading"
                      ref={headingRef}
                      tabIndex={-1}
                      className={RESULT_HEADING_CLASS}
                    >
                      Possibly out of scope, but check the e-commerce net
                    </h2>
                  </div>
                  <p className={`${BODY_CLASS} mb-4`}>
                    None of the named categories applies on your answers. One caution: the
                    e-commerce category is wider than people expect. If consumers in the EU can
                    buy anything from you through a website or app, that sales journey is an
                    e-commerce service and is covered even if your core business is not on the
                    list. Purely informational sites with no consumer transactions are the
                    typical genuinely-out-of-scope case.
                  </p>
                  <p className={`${BODY_CLASS} mb-6`}>
                    Other laws may still apply where you operate:{" "}
                    <Link href="/research/accessibility-laws" className={LINK_CLASS}>
                      see the global laws tracker
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 dark:border-slate-700 pt-6">
              <button type="button" onClick={reset} className={BACK_CLASS}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Start again
              </button>
              <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Guidance only, not legal advice. Edge cases belong with your lawyer.
              </p>
            </div>
          </section>
        )}

        {step !== "result" && (
          <p className="mt-6 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Nothing you enter leaves your browser. No answers are stored or sent.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
