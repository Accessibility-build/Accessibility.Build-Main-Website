"use client"

import { useMemo, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Check, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { ENTITY_OPTIONS, POPULATION_QUESTION } from "@/lib/title-ii/data"
import { EAA_PRODUCTS, EAA_SERVICES, splitEaaCategories, type EaaCategoryId } from "@/lib/law-finder/eaa"
import {
  PLACE_OPTIONS,
  SECTOR_OPTIONS,
  STATE_OPTIONS,
  STEP_TITLES,
  canadaQuestions,
  euQuestions,
  normaliseProfile,
  parseCount,
  stepsFor,
  usQuestions,
  validateStep,
  type FieldError,
  type StepId,
} from "@/lib/law-finder/questions"
import { buildResults, toIsoDate, type ResultGroup } from "@/lib/law-finder/results"
import { EMPTY_PROFILE, type FinderData, type Place, type Profile, type UsState } from "@/lib/law-finder/types"
import { CheckGroup, NumberField, RadioGroup, linkClass, primaryButtonClass, secondaryButtonClass } from "./fields"
import LawFinderResults from "./law-finder-results"

/**
 * Accessibility Law Finder: a questionnaire that sorts each accessibility law
 * the site tracks into "likely applies", "may apply, check this" or "does not
 * appear to apply". Everything runs in the browser. Answers live in component
 * state only: nothing is stored, sent or put in the address.
 *
 * On a wide screen the steps are listed beside the questions and the answer
 * options sit in columns; on a phone the list gives way to "Step 2 of 5" and a
 * bar, and each option takes a row.
 *
 * One step at a time, with focus moved to the step heading, as in the EAA
 * Scope Checker. The European step follows Directive (EU) 2019/882 itself,
 * and the checker takes its lists from the same file: see lib/law-finder/eaa.ts.
 *
 * Every question a "does not appear to apply" result can rest on is required,
 * and each tick list that may be empty has a "None of these" box, so a skipped
 * question can never read as a "no".
 */

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

const YES_NO_UNSURE = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unsure", label: "Not sure" },
] as const

const railFocus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"

interface StepRailProps {
  steps: StepId[]
  current: StepId
  onGo: (step: StepId) => void
  /** Set on the results screen: the groups to jump to. */
  groups: ResultGroup[] | null
}

/**
 * The list of steps beside the questions, shown from 1024px. A finished step
 * is a button that goes back to it; the current and later steps are text, so
 * the only way forward is Continue, which checks the answers. Each state has a
 * mark and wording of its own, so it never rests on colour.
 */
function StepRail({ steps, current, onGo, groups }: StepRailProps) {
  const currentIndex = steps.indexOf(current)
  return (
    <div className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
      <nav aria-label="Finder steps">
        <ol className="list-none space-y-1 p-0">
          {steps.map((id, index) => {
            const done = index < currentIndex
            const isCurrent = index === currentIndex
            const marker = (
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                  done && "border-blue-700 bg-blue-700 text-white dark:border-blue-300 dark:bg-blue-300 dark:text-slate-950",
                  isCurrent && "border-blue-700 text-blue-800 dark:border-blue-300 dark:text-blue-200",
                  !done && !isCurrent && "border-slate-400 text-slate-600 dark:border-slate-500 dark:text-slate-400",
                )}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </span>
            )
            return (
              <li key={id} aria-current={isCurrent ? "step" : undefined}>
                {done ? (
                  <button
                    type="button"
                    onClick={() => onGo(id)}
                    className={cn(
                      "group flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
                      railFocus,
                    )}
                  >
                    {marker}
                    <span>
                      <span className="underline decoration-slate-400 underline-offset-4 group-hover:decoration-2">{STEP_TITLES[id]}</span>
                      <span className="sr-only"> (done, go back to it)</span>
                    </span>
                  </button>
                ) : (
                  <span
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-2 py-2",
                      isCurrent ? "bg-blue-50 font-semibold text-slate-900 dark:bg-blue-950/40 dark:text-white" : "text-slate-600 dark:text-slate-400",
                    )}
                  >
                    {marker}
                    <span>{STEP_TITLES[id]}</span>
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
      {(current === "organisation" || current === "places") && steps.length === 3 ? (
        <p className="mt-4 px-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Steps for the United States, the European Union and Canada are added when you pick those places.
        </p>
      ) : null}
      {groups ? (
        <nav aria-label="Jump to a part of your results" className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
          <ul className="list-none space-y-1 p-0">
            {groups.map((group) => (
              <li key={group.group}>
                <a href={`#finder-group-${group.group}`} className={cn("flex min-h-9 items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm", linkClass)}>
                  <span>{group.label}</span>
                  <span className="tabular-nums">{group.rows.length}</span>
                </a>
              </li>
            ))}
            <li>
              <a href="#finder-keep-heading" className={cn("flex min-h-9 items-center rounded-lg px-2 py-1.5 text-sm", linkClass)}>
                Keep these results
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </div>
  )
}

export default function LawFinder({ data }: { data: FinderData }) {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE)
  const [employeesText, setEmployeesText] = useState("")
  const [ontarioText, setOntarioText] = useState("")
  const [step, setStep] = useState<StepId>("organisation")
  const [errors, setErrors] = useState<FieldError[]>([])
  const [today, setToday] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  const steps = stepsFor(profile)
  const stepNumber = Math.max(1, steps.indexOf(step) + 1)
  const errorFor = (field: string) => errors.find((error) => error.field === field)?.message ?? null
  const set = (patch: Partial<Profile>) => setProfile((current) => ({ ...current, ...patch }))

  const goTo = (next: StepId) => {
    setErrors([])
    setStep(next)
    // Move focus to the step heading so keyboard and screen reader users land
    // at the start of the new step instead of on a button that just vanished.
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  const stepErrors = (current: StepId): FieldError[] => {
    const found = validateStep(current, profile)
    if (current === "organisation") {
      const parsed = parseCount(employeesText)
      if (parsed.error) found.push({ field: "employees", message: parsed.error })
    }
    if (current === "canada" && profile.established.includes("canada")) {
      const parsed = parseCount(ontarioText)
      if (parsed.error) found.push({ field: "employees-ontario", message: parsed.error })
    }
    return found
  }

  const next = () => {
    const found = stepErrors(step)
    if (found.length > 0) {
      setErrors(found)
      requestAnimationFrame(() => errorRef.current?.focus())
      return
    }
    const cleaned = normaliseProfile({
      ...profile,
      employees: parseCount(employeesText).value,
      employeesOntario: profile.established.includes("canada") ? parseCount(ontarioText).value : null,
    })
    setProfile(cleaned)
    const order = stepsFor(cleaned)
    const target = order[order.indexOf(step) + 1] ?? "result"
    if (target === "result") setToday(toIsoDate(new Date()))
    goTo(target)
  }

  const back = () => {
    const index = steps.indexOf(step)
    goTo(steps[Math.max(0, index - 1)])
  }

  const reset = () => {
    setProfile(EMPTY_PROFILE)
    setEmployeesText("")
    setOntarioText("")
    setToday(null)
    goTo("organisation")
  }

  const groups = useMemo(
    () => (step === "result" && today ? buildResults(data, profile, today) : null),
    [data, profile, step, today],
  )

  const us = usQuestions(profile)
  const eu = euQuestions(profile)
  const canada = canadaQuestions(profile)
  const population = profile.titleIiEntity ? POPULATION_QUESTION[profile.titleIiEntity] : undefined
  const eaa = splitEaaCategories(profile.eaaCategories)

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12 xl:gap-16">
      <StepRail steps={steps} current={step} onGo={goTo} groups={groups} />
      <div className="min-w-0">
        {step !== "result" && (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              next()
            }}
            aria-labelledby="finder-step-heading"
          >
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              Step {stepNumber} of {steps.length}
            </p>
            {/* The same progress as a bar, for windows too narrow for the list of steps. */}
            <div className="mb-4 flex gap-1 lg:hidden" aria-hidden="true">
              {steps.map((id, index) => (
                <span
                  key={id}
                  className={cn("h-1.5 flex-1 rounded-full", index < stepNumber ? "bg-blue-700 dark:bg-blue-300" : "bg-slate-200 dark:bg-slate-700")}
                />
              ))}
            </div>
            <h2
              id="finder-step-heading"
              ref={headingRef}
              tabIndex={-1}
              className="scroll-mt-28 text-2xl font-bold text-slate-900 dark:text-white mb-6 outline-none"
            >
              {STEP_TITLES[step]}
            </h2>

            {errors.length > 0 && (
              <div
                ref={errorRef}
                tabIndex={-1}
                role="alert"
                aria-labelledby="finder-error-heading"
                className="mb-8 scroll-mt-28 rounded-lg border-2 border-red-700 dark:border-red-300 p-4 outline-none"
              >
                <h3 id="finder-error-heading" className="font-semibold text-red-800 dark:text-red-200">
                  {errors.length === 1 ? "There is 1 thing to fix before you continue" : `There are ${errors.length} things to fix before you continue`}
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {errors.map((error) => (
                    <li key={error.field}>
                      <a
                        href={`#${error.field}`}
                        className={linkClass}
                        onClick={(event) => {
                          event.preventDefault()
                          const target = document.getElementById(error.field)
                          target?.scrollIntoView({ block: "start" })
                          const focusable = target?.matches("input") ? target : (target?.querySelector("input") as HTMLElement | null)
                          ;(focusable ?? target)?.focus()
                        }}
                      >
                        {error.message}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-10">
              {step === "organisation" && (
                <>
                  <RadioGroup
                    id="org-type"
                    legend="What kind of organisation is it?"
                    options={[
                      {
                        value: "public",
                        label: "A public body",
                        detail: "A government department or agency, a council or local authority, a public school or university, or another body run or mainly funded by the state",
                      },
                      { value: "private", label: "A private business or non-profit", detail: "Any company, charity or other organisation that is not a public body" },
                    ]}
                    value={profile.orgType}
                    onChange={(orgType) => set({ orgType })}
                    error={errorFor("org-type")}
                  />
                  <RadioGroup
                    id="serves-public"
                    legend="Who do you offer goods or services to?"
                    hint="Several laws protect consumers or members of the public, so sales to other organisations alone do not count for them."
                    options={[
                      { value: "yes", label: "The general public or consumers", detail: "On their own, or as well as organisations" },
                      { value: "no", label: "Only other businesses or government bodies" },
                    ]}
                    value={profile.servesPublic}
                    onChange={(servesPublic) => set({ servesPublic })}
                    error={errorFor("serves-public")}
                  />
                  <RadioGroup
                    id="sector"
                    columns={3}
                    legend="Which sector fits best?"
                    hint="A few laws leave out, or add rules for, particular sectors."
                    options={SECTOR_OPTIONS}
                    value={profile.sector}
                    onChange={(sector) => set({ sector })}
                    error={errorFor("sector")}
                  />
                  <NumberField
                    id="employees"
                    label="How many people does the organisation employ in total?"
                    hint="Some laws start at 10, 15 or 100 employees. Leave this blank if you do not know, and the results will say where the number matters."
                    value={employeesText}
                    onChange={setEmployeesText}
                    error={errorFor("employees")}
                  />
                </>
              )}

              {step === "places" && (
                <>
                  <CheckGroup<Place>
                    id="established"
                    columns={3}
                    legend="Where does the organisation have offices, premises or staff?"
                    hint="Tick every place that applies. Great Britain and Northern Ireland are listed apart because the Equality Act 2010's rules on services are law in the first and not in the second."
                    options={PLACE_OPTIONS}
                    values={profile.established}
                    onToggle={(place) => set({ established: toggle(profile.established, place) })}
                    error={errorFor("established")}
                  />
                  <CheckGroup<Place>
                    id="serves"
                    columns={3}
                    legend="Where are its customers or users?"
                    hint="Tick every place where people or organisations buy from you or use your website, app, product or service, including places you sell into from abroad."
                    options={PLACE_OPTIONS}
                    values={profile.serves}
                    onToggle={(place) => set({ serves: toggle(profile.serves, place) })}
                    error={errorFor("serves")}
                  />
                </>
              )}

              {step === "us" && (
                <>
                  {us.publicLevel && (
                    <RadioGroup
                      id="us-public-level"
                      columns={3}
                      legend="Which part of government are you, in US terms?"
                      options={[
                        { value: "federal", label: "US federal", detail: "A department or agency of the United States government" },
                        {
                          value: "state-local",
                          label: "US state or local",
                          detail: "A state or territory, or a county, city, town, public school district, public university, special district or similar",
                        },
                        {
                          value: "other",
                          label: "Neither",
                          detail: "A public body of another country, an international body or a tribal government. US law treats these differently from US governments",
                        },
                      ]}
                      value={profile.usPublicLevel}
                      onChange={(usPublicLevel) => set({ usPublicLevel })}
                      error={errorFor("us-public-level")}
                    />
                  )}
                  {us.entity && (
                    <RadioGroup
                      id="us-entity"
                      legend="Which of these are you?"
                      hint="The ADA Title II web rule sets its compliance date by the kind of body and its population."
                      options={ENTITY_OPTIONS.map((option) => ({ value: option.value, label: option.label, detail: option.hint }))}
                      value={profile.titleIiEntity}
                      onChange={(titleIiEntity) => set({ titleIiEntity, titleIiPopulation: null })}
                      error={errorFor("us-entity")}
                    />
                  )}
                  {us.population && profile.titleIiEntity === "state" && (
                    <RadioGroup
                      id="us-population"
                      columns={3}
                      legend="What was your state's or territory's population in the 2020 Census?"
                      hint="A state agency uses the figure for its state. The rule counts American Samoa and the Northern Mariana Islands as States, and both were under 50,000 in the 2020 Census (49,710 and 47,329), so they have the later date."
                      options={[
                        { value: "large", label: "50,000 or more" },
                        { value: "small", label: "Under 50,000" },
                        { value: "unknown", label: "I don't know" },
                      ]}
                      value={profile.titleIiPopulation}
                      onChange={(titleIiPopulation) => set({ titleIiPopulation })}
                      error={errorFor("us-population")}
                    />
                  )}
                  {us.population && profile.titleIiEntity !== "state" && population && (
                    <RadioGroup
                      id="us-population"
                      columns={3}
                      legend={population.legend}
                      hint={
                        <>
                          {population.hint}{" "}
                          <a href={population.lookup.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            {population.lookup.label}
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                        </>
                      }
                      options={[
                        { value: "large", label: "50,000 or more" },
                        { value: "small", label: "Under 50,000" },
                        { value: "unknown", label: "I don't know" },
                      ]}
                      value={profile.titleIiPopulation}
                      onChange={(titleIiPopulation) => set({ titleIiPopulation })}
                      error={errorFor("us-population")}
                    />
                  )}
                  {us.states && (
                    <CheckGroup<UsState>
                      id="us-states"
                      columns={4}
                      legend="In which of these states do you have offices, premises or staff, or are you registered?"
                      hint="These are the states with a law in our tracker. Include a state where your company is registered or has its registered office, because three of these laws turn on that."
                      options={STATE_OPTIONS}
                      values={profile.usStates}
                      onToggle={(state) => set({ usStates: toggle(profile.usStates, state), usStatesNone: false })}
                      none={{
                        label: "None of these states",
                        checked: profile.usStatesNone,
                        onToggle: () => (profile.usStatesNone ? set({ usStatesNone: false }) : set({ usStatesNone: true, usStates: [], usStateBranch: null })),
                      }}
                      error={errorFor("us-states")}
                    />
                  )}
                  {us.stateBranch && (
                    <RadioGroup
                      id="us-state-branch"
                      legend="Which branch of state government are you part of?"
                      hint="California's website law for state bodies covers the executive branch under the Governor, and New York's leaves out the legislature and the courts."
                      options={[
                        { value: "executive", label: "The executive branch", detail: "A department, board, commission or office under the Governor" },
                        { value: "legislature-judiciary", label: "The legislature or the courts" },
                        { value: "other", label: "Something else", detail: "For example a state university, or an office that does not answer to the Governor" },
                        { value: "unsure", label: "Not sure" },
                      ]}
                      value={profile.usStateBranch}
                      onChange={(usStateBranch) => set({ usStateBranch })}
                      error={errorFor("us-state-branch")}
                    />
                  )}
                  {us.premises && (
                    <RadioGroup
                      id="us-premises"
                      legend="Do you have premises in the US that are open to the public?"
                      hint="For example a shop, restaurant, hotel, clinic, bank branch, gym, private school, or an office that clients visit."
                      options={[
                        { value: "yes", label: "Yes" },
                        { value: "no", label: "No, we have no premises the public can visit" },
                      ]}
                      value={profile.usPremises}
                      onChange={(usPremises) => set({ usPremises })}
                      error={errorFor("us-premises")}
                    />
                  )}
                  {us.exempt && (
                    <CheckGroup<"exempt">
                      id="us-exempt"
                      columns={1}
                      legend="Does this describe you?"
                      hint="ADA Title III does not apply to religious organisations or entities they control, or to private clubs and establishments that are not in fact open to the public (42 U.S.C. 12187 and 2000a(e)). The club exemption does not reach facilities that a club makes available to the customers or patrons of an establishment the Civil Rights Act of 1964 covers. Leave this unticked if it does not describe you."
                      options={[{ value: "exempt", label: "A religious organisation, an entity controlled by one, or a private club that is not open to the public" }]}
                      values={profile.usExemptEntity ? ["exempt"] : []}
                      onToggle={() => set({ usExemptEntity: !profile.usExemptEntity })}
                    />
                  )}
                  {us.customers && (
                    <RadioGroup
                      id="us-nationwide"
                      legend="Do you have customers or users in every US state?"
                      hint="Answer yes if you do not limit where in the US people can buy from you or use your website, app or service."
                      options={[
                        { value: "yes", label: "Yes, across the US" },
                        { value: "no", label: "No, only in particular states" },
                      ]}
                      value={profile.usNationwide}
                      onChange={(usNationwide) => set({ usNationwide })}
                      error={errorFor("us-nationwide")}
                    />
                  )}
                  {us.customerStates && (
                    <CheckGroup<UsState>
                      id="us-customer-states"
                      columns={4}
                      legend="In which of these states do you have customers or users?"
                      hint="Tick every state that applies, including states where you also have premises."
                      options={STATE_OPTIONS}
                      values={profile.usCustomerStates}
                      onToggle={(state) => set({ usCustomerStates: toggle(profile.usCustomerStates, state), usCustomerStatesNone: false })}
                      none={{
                        label: "None of these states",
                        checked: profile.usCustomerStatesNone,
                        onToggle: () =>
                          profile.usCustomerStatesNone ? set({ usCustomerStatesNone: false }) : set({ usCustomerStatesNone: true, usCustomerStates: [] }),
                      }}
                      error={errorFor("us-customer-states")}
                    />
                  )}
                  <RadioGroup
                    id="us-funding"
                    columns={4}
                    legend="Do you receive US federal financial assistance?"
                    hint="Grants, loans and similar funding from a federal agency. If Medicare or Medicaid pays you, check before answering No: the Department of Health and Human Services (HHS) says State Medicaid programs and the managed care plans they fund are covered, and cites a court holding that Medicare and Medicaid are federal financial assistance for Section 504 (89 FR 40074). A contract to sell goods or services to an agency does not count under the HHS rule."
                    options={[
                      { value: "hhs", label: "Yes, including from HHS" },
                      { value: "other", label: "Yes, but not from HHS" },
                      { value: "none", label: "No" },
                      { value: "unsure", label: "Not sure" },
                    ]}
                    value={profile.usFederalFunding}
                    onChange={(usFederalFunding) => set({ usFederalFunding })}
                    error={errorFor("us-funding")}
                  />
                  {us.vendor && (
                    <CheckGroup<"federal" | "state-local">
                      id="us-vendor"
                      columns={3}
                      legend="Do you sell technology products or services to government bodies in the US?"
                      hint="Software, websites, apps, hardware or IT services."
                      options={[
                        { value: "federal", label: "To federal agencies" },
                        { value: "state-local", label: "To state or local governments, including public schools" },
                      ]}
                      values={[...(profile.usFederalVendor ? (["federal"] as const) : []), ...(profile.usStateLocalVendor ? (["state-local"] as const) : [])]}
                      onToggle={(value) =>
                        value === "federal"
                          ? set({ usFederalVendor: !profile.usFederalVendor, usVendorNone: false })
                          : set({ usStateLocalVendor: !profile.usStateLocalVendor, usVendorNone: false })
                      }
                      none={{
                        label: "Neither",
                        checked: profile.usVendorNone,
                        onToggle: () =>
                          profile.usVendorNone ? set({ usVendorNone: false }) : set({ usVendorNone: true, usFederalVendor: false, usStateLocalVendor: false }),
                      }}
                      error={errorFor("us-vendor")}
                    />
                  )}
                  <RadioGroup
                    id="us-comms"
                    columns={3}
                    legend="Do you provide calling, messaging or video conferencing services in the US, or make equipment or software for them?"
                    hint="Phone or VoIP calling, text messaging between people, or video conferencing, or the phones, devices and software used for them."
                    options={YES_NO_UNSURE}
                    value={profile.usComms}
                    onChange={(usComms) => set({ usComms })}
                    error={errorFor("us-comms")}
                  />
                  <RadioGroup
                    id="us-video"
                    columns={3}
                    legend="Do you put video programming online in the US, or make devices or software that play or record video?"
                    hint="Answer yes if you deliver, over the internet, video programming that was shown on US television with captions, or if you make apparatus or software that receives, plays back or records video programming, or navigation devices used to choose channels and programmes."
                    options={YES_NO_UNSURE}
                    value={profile.usVideo}
                    onChange={(usVideo) => set({ usVideo })}
                    error={errorFor("us-video")}
                  />
                </>
              )}

              {step === "eu" && (
                <>
                  {eu.products && (
                    <CheckGroup<EaaCategoryId>
                      id="eaa-products"
                      legend="Do you make, import or distribute any of these products for the EU market?"
                      hint="The European Accessibility Act covers these products when they are placed on the EU market, whoever buys them, so tick them even if you sell only to businesses."
                      options={EAA_PRODUCTS.map((category) => ({ value: category.id, label: category.label, detail: category.detail }))}
                      values={eaa.products}
                      onToggle={(id) => set({ eaaCategories: toggle(profile.eaaCategories, id), eaaProductsNone: false })}
                      none={{
                        label: "None of these products",
                        checked: profile.eaaProductsNone,
                        onToggle: () => (profile.eaaProductsNone ? set({ eaaProductsNone: false }) : set({ eaaProductsNone: true, eaaCategories: eaa.services })),
                      }}
                      error={errorFor("eaa-products")}
                    />
                  )}
                  {eu.consumers && (
                    <RadioGroup
                      id="eaa-consumers"
                      legend="Do you provide services to consumers in the EU?"
                      hint="A consumer is a person who buys or uses the service outside their trade, business or profession. Selling online to people in an EU member state counts, wherever your organisation is based. Sales to businesses alone do not."
                      options={[
                        { value: "yes", label: "Yes, we serve consumers in the EU" },
                        { value: "no", label: "No, only businesses or public bodies, or nobody in the EU" },
                      ]}
                      value={profile.eaaConsumers}
                      onChange={(eaaConsumers) => set({ eaaConsumers })}
                      error={errorFor("eaa-consumers")}
                    />
                  )}
                  {eu.services && (
                    <CheckGroup<EaaCategoryId>
                      id="eaa-services"
                      legend="Which of these services do you provide to consumers in the EU?"
                      hint="Select everything that applies. These are the services the Act names. E-commerce is the broadest: an ordinary online shop selling to consumers is in it."
                      options={EAA_SERVICES.map((category) => ({ value: category.id, label: category.label, detail: category.detail }))}
                      values={eaa.services}
                      onToggle={(id) => set({ eaaCategories: toggle(profile.eaaCategories, id), eaaNone: false })}
                      none={{
                        label: "None of these",
                        checked: profile.eaaNone,
                        onToggle: () => (profile.eaaNone ? set({ eaaNone: false }) : set({ eaaNone: true, eaaCategories: eaa.products, eaaMicro: null })),
                      }}
                      error={errorFor("eaa-services")}
                    />
                  )}
                  {eu.micro && (
                    <RadioGroup
                      id="eaa-micro"
                      columns={3}
                      legend="Are you a microenterprise?"
                      hint="Under the Act a microenterprise employs fewer than 10 people AND has either an annual turnover of no more than 2 million euro or an annual balance sheet total of no more than 2 million euro. Meeting one of the two money limits is enough. The exemption is for services only."
                      options={[
                        { value: "yes", label: "Yes", detail: "Fewer than 10 people, and turnover or balance sheet total of no more than 2 million euro" },
                        { value: "no", label: "No", detail: "10 or more people, or both turnover and balance sheet total above 2 million euro" },
                        { value: "unsure", label: "Not sure" },
                      ]}
                      value={profile.eaaMicro}
                      onChange={(eaaMicro) => set({ eaaMicro })}
                      error={errorFor("eaa-micro")}
                    />
                  )}
                </>
              )}

              {step === "canada" && (
                <>
                  <RadioGroup
                    id="ca-federal"
                    columns={3}
                    legend="Is the organisation federally regulated in Canada?"
                    hint="The Accessible Canada Act covers federal departments, agencies and Crown corporations, and businesses within the legislative authority of Parliament. The government's examples include banking, parcel services, pipelines and trucking, and its regulations also name broadcasting, telecommunications and transport providers."
                    options={[
                      { value: "yes", label: "Yes" },
                      { value: "no", label: "No, we are provincially regulated" },
                      { value: "unsure", label: "Not sure" },
                    ]}
                    value={profile.caFederallyRegulated}
                    onChange={(caFederallyRegulated) => set({ caFederallyRegulated })}
                    error={errorFor("ca-federal")}
                  />
                  {canada.ontarioEmployees && (
                    <NumberField
                      id="employees-ontario"
                      label="How many employees do you have in Ontario?"
                      hint="Ontario's rules start at 1 employee in the province, its reporting duty at 20 and its website rule at 50. Enter 0 if you have none."
                      value={ontarioText}
                      onChange={setOntarioText}
                      error={errorFor("employees-ontario")}
                    />
                  )}
                  {canada.ontarioPublicKind && (
                    <RadioGroup
                      id="ca-ontario-kind"
                      columns={3}
                      legend="If you have employees in Ontario, which of these are you?"
                      hint="Ontario sets a different reporting cycle for each. Skip this if you have no employees in Ontario."
                      options={[
                        { value: "government", label: "The Government of Ontario or the Legislative Assembly", detail: "Including a ministry" },
                        {
                          value: "designated",
                          label: "A designated public sector organization",
                          detail: "A municipality, district school board, hospital, college of applied arts and technology, university that receives operating grants from the Government of Ontario, or public transportation organization, or another body the regulation lists",
                        },
                        { value: "unsure", label: "Neither, or not sure" },
                      ]}
                      value={profile.ontarioPublicKind}
                      onChange={(ontarioPublicKind) => set({ ontarioPublicKind })}
                    />
                  )}
                </>
              )}
            </div>

            {/* Kept on the left: the right edge of a wide window is where the floating assistant button sits. */}
            <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-6 dark:border-slate-700">
              {stepNumber > 1 ? (
                <button type="button" onClick={back} className={secondaryButtonClass}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </button>
              ) : null}
              <button type="submit" className={primaryButtonClass}>
                {steps[steps.indexOf(step) + 1] === "result" ? "See my results" : "Continue"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-6 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Nothing you enter leaves your browser. No answers are stored or sent.
            </p>
          </form>
        )}

        {step === "result" && groups && today && (
          <LawFinderResults
            data={data}
            groups={groups}
            today={today}
            headingRef={headingRef}
            onChangeAnswers={() => goTo("organisation")}
            onReset={reset}
          />
        )}
      </div>
    </div>
  )
}
