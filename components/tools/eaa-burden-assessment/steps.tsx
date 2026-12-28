"use client"

import Link from "next/link"
import {
  ANNEX_IV_2_TECHNICAL_DOCUMENTATION,
  ANNEX_VI_COST_GROUPS,
  ARTICLE_16_1_EXCEPTION,
  ARTICLE_19_2,
  ARTICLE_23_1_A,
  ARTICLE_2_4,
  ARTICLE_32,
  ARTICLE_4_5,
  DEFINITIONS,
  DIRECTIVE,
  RECITALS,
  REQUIREMENT_GROUPS,
  ROLES,
  annexCriterion,
  article14,
  type CostElementId,
  type Role,
} from "@/lib/eaa-burden/directive"
import {
  LONG_TEXT_MAX,
  SHORT_TEXT_MAX,
  annexRatios,
  cleanCurrency,
  dealsWith,
  formatAmount,
  formatDate,
  formatPercent,
  isMicroDealingWithProducts,
  isMicroServiceProvider,
  ratioArithmetic,
  renewalRuleApplies,
  retentionCheck,
  reviewDate,
  sizeOf,
  sizeSummary,
  toIsoDate,
  type BurdenState,
  type Funding,
} from "@/lib/eaa-burden/model"
import { NO_THRESHOLD_NOTE, documentationDuty, groundsLabel, informText, renewalText, retentionText, reviewText } from "@/lib/eaa-burden/record"
import { cn } from "@/lib/utils"
import { AmountField, BODY, CheckboxGroup, Computed, DateField, FOCUS, HINT, LABEL, LINK, Note, Quote, RadioGroup, TextAreaField, TextField } from "./fields"
import { updateState } from "./store"

// The five steps of the worksheet. They follow the order of the Directive: who the operator is
// (Article 3), what decides whether Article 14 can be relied on at all (Articles 4(5), 14(1) and
// 14(6)), the Annex VI criteria, the operator's own reasoning, and the record-keeping duties in
// Article 14(3), (4), (5) and (8). Nothing here draws a conclusion for the visitor.

export interface StepProps {
  state: BurdenState
  headingRef: React.RefObject<HTMLHeadingElement | null>
}

const SECTION_HEADING = "mt-10 text-lg font-semibold text-slate-900 dark:text-white"
const FIELDSET = "mt-8 rounded-xl border border-slate-300 p-4 dark:border-slate-700 sm:p-6"
const FIELDSET_LEGEND = "px-2 text-lg font-semibold text-slate-900 dark:text-white"

function StepHeading({ number, title, headingRef }: { number: number; title: string; headingRef: StepProps["headingRef"] }) {
  return (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className="scroll-mt-28 rounded-sm font-serif text-2xl font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-white"
    >
      Step {number}: {title}
    </h2>
  )
}

/** Annex VI wording turned into a field label: first letter raised, closing punctuation dropped. */
function asLabel(text: string): string {
  const trimmed = text.replace(/[;.:]\s*$/, "")
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

// ---------------------------------------------------------------------------------------------
// Step 1
// ---------------------------------------------------------------------------------------------

export function StepOperator({ state, headingRef }: StepProps) {
  const size = sizeOf(state)
  const deals = dealsWith(state)
  const groups = REQUIREMENT_GROUPS.filter((group) => deals === null || group.dealsWith === deals)

  return (
    <section>
      <StepHeading number={1} title="Who you are and what you are assessing" headingRef={headingRef} />
      <p className={cn("mt-3 max-w-[68ch]", BODY)}>
        Article 14 puts the assessment on the economic operator. Start by recording which kind of operator you are,
        how large the enterprise is, and which product or service and which requirements this assessment covers.
      </p>

      <TextField
        className="mt-6 max-w-xl"
        label="Name of the economic operator (optional)"
        hint="Shown on the record and the Excel file."
        value={state.operatorName}
        maxLength={SHORT_TEXT_MAX}
        autoComplete="organization"
        onChange={(operatorName) => updateState({ operatorName })}
      />

      <Quote quote={DEFINITIONS.economicOperator} className="mt-8" />
      <RadioGroup<Role>
        legend="Your role for this product or service"
        hint="The descriptions are the Directive's definitions. If you act in more than one role, this worksheet covers one at a time."
        source="Article 3(4) and Article 3(17) to (21)"
        options={ROLES.map((role) => ({
          value: role.id,
          label: role.label,
          description: `${role.definition.text} (${role.definition.ref})`,
        }))}
        value={state.role}
        onChange={(role) => {
          const next = ROLES.find((option) => option.id === role)?.dealsWith
          updateState((current) => ({
            ...current,
            role,
            // Ticks that belong to the other kind of operator would be hidden, so they are dropped.
            requirementGroups: current.requirementGroups.filter((id) => REQUIREMENT_GROUPS.find((group) => group.id === id)?.dealsWith === next),
          }))
        }}
      />

      <fieldset className={FIELDSET}>
        <legend className={FIELDSET_LEGEND}>Size of the enterprise</legend>
        <p className={cn("max-w-[68ch]", BODY)}>
          Article 14 treats microenterprises differently, so the worksheet needs to know whether you are one. The
          test is in the definition:
        </p>
        <Quote quote={DEFINITIONS.microenterprise} />
        <div className="grid gap-6 lg:grid-cols-3">
          <AmountField
            label="Persons employed"
            unit="number of persons"
            kind="count"
            source="Article 3(23)"
            hint="Fewer than 10 for a microenterprise. Fractions are accepted, for example 9.5, and a single comma or point in this field is always read as the decimal mark."
            value={state.persons}
            onChange={(persons) => updateState({ persons })}
          />
          <AmountField
            label="Annual turnover"
            unit="EUR"
            source="Article 3(23)"
            hint="Not exceeding EUR 2 million for a microenterprise."
            value={state.turnover}
            onChange={(turnover) => updateState({ turnover })}
          />
          <AmountField
            label="Annual balance sheet total"
            unit="EUR"
            source="Article 3(23)"
            hint="Not exceeding EUR 2 million. The turnover or this figure within the limit is enough."
            value={state.balanceSheet}
            onChange={(balanceSheet) => updateState({ balanceSheet })}
          />
        </div>
        <div className="mt-6">
          <Computed label="On the figures entered" value={sizeSummary(size)} detail={size.reason} />
        </div>
        {size.micro === true && deals === "service" ? (
          <p className={cn("mt-3 max-w-[68ch] text-sm", BODY)}>
            Article 4(5) exempts microenterprises providing services from the service requirements. Step 2 shows what it
            says.
          </p>
        ) : null}
        {size.micro === true && deals === "product" ? (
          <p className={cn("mt-3 max-w-[68ch] text-sm", BODY)}>
            Microenterprises dealing with products are not exempt from the requirements, but Article 14(4) and Article
            14(8) lighten what they must document and send. Step 5 shows what they say.
          </p>
        ) : null}
        <Note title="What this size test does not do">
          <p>
            It applies the figures in Article 3(23) and Article 3(24) to what you type and nothing else. Recital 53
            says how the definitions are meant to be read:
          </p>
          <Quote quote={RECITALS.genuineSme} />
          <p>
            The Annex to that Recommendation counts staff in annual work units, so part-time and seasonal staff
            count as fractions (Article 5). Under its Article 6(2), the figures of a partner enterprise immediately
            upstream or downstream are added in proportion to the interest in the capital or the voting rights,
            whichever is greater, and 100% of the figures of a linked enterprise are added unless they are already
            in consolidated accounts. Its Article 4 says which accounting period counts. The worksheet does not apply
            those rules. If you are part of a group or close to a limit, check them before you rely on
            microenterprise status.
          </p>
        </Note>
        <details className="mt-4">
          <summary className={cn("cursor-pointer rounded-sm text-sm font-medium text-teal-800 dark:text-teal-300", FOCUS)}>
            The definition of small and medium-sized enterprises
          </summary>
          <Quote quote={DEFINITIONS.sme} />
          <p className={cn("max-w-[68ch] text-sm", BODY)}>
            Article 14 gives SMEs no relief of their own. The paragraphs that change what Article 14 asks of you
            mention microenterprises only.
          </p>
        </details>
      </fieldset>

      <TextField
        className="mt-8 max-w-xl"
        label="The product or service this assessment covers"
        source="Article 14(5) and Article 14(8)"
        hint={
          <>
            Name one. Article 14(8) speaks of relying on the exception &ldquo;for a specific product or service&rdquo;,
            and Article 14(5) of &ldquo;each category or type of service&rdquo;.
          </>
        }
        value={state.subject}
        maxLength={SHORT_TEXT_MAX}
        onChange={(subject) => updateState({ subject })}
      />

      <CheckboxGroup
        className="mt-8"
        legend="Groups of accessibility requirements concerned (optional)"
        source="Article 4(2) and Article 4(3); Annex I"
        hint={
          <>
            Article 14(1) limits &ldquo;the accessibility requirements referred to in Article 4&rdquo;, which sit in
            Annex I: Sections I and II for products, Sections III and IV for services. The groups for services come
            from our{" "}
            <Link href="/checklists/eaa" className={LINK}>
              EAA readiness checklist
            </Link>
            , which lists each requirement. The duties of manufacturers, importers and distributors in Articles 7 to
            12 are not on this list, because Article 14 does not limit them.
            {deals === null ? " Choose a role above to see only the groups for products or for services." : ""}
          </>
        }
        options={groups.map((group) => ({ value: group.id, label: group.title, description: group.source }))}
        values={state.requirementGroups}
        onToggle={(id, checked) =>
          updateState((current) => ({
            ...current,
            requirementGroups: checked ? [...new Set([...current.requirementGroups, id])] : current.requirementGroups.filter((each) => each !== id),
          }))
        }
      />

      <TextAreaField
        className="mt-8 max-w-3xl"
        label="The accessibility requirements this assessment concerns"
        source="Article 14(1), Article 16(1) and Recital 66"
        hint={
          <>
            List each requirement you think you cannot fully meet, with its place in Annex I. Article 14(1) limits
            the requirements only &ldquo;to the extent&rdquo; of the alteration or the burden. For disproportionate
            burden, Recital 66 speaks of exceptions to &ldquo;one or more accessibility requirements&rdquo; decided
            &ldquo;in each individual case&rdquo;, and for products Article 16(1) has the declaration of conformity
            state which requirements are subject to the exception.
          </>
        }
        value={state.requirements}
        maxLength={LONG_TEXT_MAX}
        rows={5}
        onChange={(requirements) => updateState({ requirements })}
      />
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// Step 2
// ---------------------------------------------------------------------------------------------

const FUNDING_OPTIONS: { value: Exclude<Funding, "">; label: string }[] = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
  { value: "unsure", label: "Not sure" },
]

export function StepGate({ state, headingRef }: StepProps) {
  const size = sizeOf(state)
  const paragraph1 = article14("1")
  const microService = isMicroServiceProvider(state)

  return (
    <section>
      <StepHeading number={2} title="Before any calculation" headingRef={headingRef} />
      <p className={cn("mt-3 max-w-[68ch]", BODY)}>
        This step covers three points the Directive settles before any figures: the ground, funding from other
        sources, and the exemption for microenterprises providing services.
      </p>
      <Note title="Scope and transition come first">
        <p>
          These three points are not the whole of it. Whether a requirement applies to you at all is a question of
          scope, which this worksheet does not test. Two provisions matter most for a website or an app: Article 2(4)
          leaves some content outside the Directive, and Article 32 has transitional measures. Content the Directive
          does not apply to needs no Article 14 assessment. Our{" "}
          <Link href="/tools/eaa-scope-checker" className={LINK}>
            EAA scope checker
          </Link>{" "}
          covers the wider scope questions.
        </p>
        <details>
          <summary className={cn("cursor-pointer rounded-sm font-medium text-teal-800 dark:text-teal-300", FOCUS)}>
            What Article 2(4) and Article 32 say
          </summary>
          <Quote quote={{ ref: ARTICLE_2_4.ref, text: ARTICLE_2_4.text }} points={ARTICLE_2_4.points} />
          <Quote quote={{ ref: ARTICLE_32.ref, text: ARTICLE_32.text }} more={ARTICLE_32.subparagraphs} />
        </details>
      </Note>

      <h3 className={SECTION_HEADING}>The ground you are assessing</h3>
      <Quote quote={paragraph1} points={paragraph1.points} />
      <CheckboxGroup
        legend="Which ground are you assessing?"
        source="Article 14(1)"
        hint="Tick one or both."
        options={[
          {
            value: "alteration",
            label: "Fundamental alteration",
            description: "Point (a): a significant change in the product or service that results in the fundamental alteration of its basic nature.",
          },
          {
            value: "burden",
            label: "Disproportionate burden",
            description: "Point (b): a disproportionate burden on you as the economic operator. Annex VI sets the criteria, which step 3 follows.",
          },
        ]}
        values={[state.groundAlteration ? "alteration" : "", state.groundBurden ? "burden" : ""].filter(Boolean)}
        onToggle={(value, checked) => updateState(value === "alteration" ? { groundAlteration: checked } : { groundBurden: checked })}
      />
      <Quote quote={article14("2")} />
      <p className={cn("max-w-[68ch] text-sm", BODY)}>
        Paragraph 2 ties the Annex VI criteria to disproportionate burden. The Directive lists no criteria for
        fundamental alteration, so that ground is reasoned in your own words in step 4.
      </p>

      <h3 className={SECTION_HEADING}>Funding for accessibility from other sources</h3>
      <Quote quote={article14("6")} />
      <RadioGroup<Exclude<Funding, "">>
        legend="Do you receive funding from sources other than your own resources, public or private, that is provided for the purpose of improving accessibility?"
        source="Article 14(6)"
        options={FUNDING_OPTIONS}
        value={state.funding}
        onChange={(funding) => updateState({ funding })}
      />
      {state.funding === "yes" ? (
        <Note title="What Article 14(6) says about that" tone="attention">
          <p>
            An operator that receives such funding &ldquo;shall not be entitled to rely on point (b) of paragraph
            1&rdquo;. Point (b) is disproportionate burden. Paragraph 6 does not mention point (a), fundamental
            alteration.
          </p>
          <p>
            Whether the funding you receive was &ldquo;provided for the purpose of improving accessibility&rdquo; is
            for you and your adviser to settle. The worksheet cannot tell, and it will let you continue.
          </p>
        </Note>
      ) : null}
      {state.funding === "unsure" ? (
        <Note title="Find out before you rely on disproportionate burden" tone="attention">
          <p>
            Article 14(6) turns on two things: that the funding comes from sources other than your own resources, and
            that it is provided for the purpose of improving accessibility.
          </p>
        </Note>
      ) : null}
      {state.funding === "yes" || state.funding === "unsure" ? (
        <TextAreaField
          className="mt-4 max-w-3xl"
          label="What the funding is and what it was provided for (optional)"
          source="Article 14(6)"
          value={state.fundingNote}
          maxLength={LONG_TEXT_MAX}
          rows={3}
          onChange={(fundingNote) => updateState({ fundingNote })}
        />
      ) : null}

      <h3 className={SECTION_HEADING}>Microenterprises providing services</h3>
      <Quote quote={ARTICLE_4_5} />
      {microService ? (
        <Note title="On the figures in step 1, this is you" tone="attention">
          <p>
            You entered a service provider with fewer than 10 persons and a turnover or balance sheet total within EUR
            2 million. Recital 70 gives the reason for the exemption:
          </p>
          <Quote quote={RECITALS.microServices} />
          <p>
            If the exemption applies to you, an Article 14 assessment of your services may not be needed. You can still
            use the worksheet. The size test has limits, which step 1 explains.
          </p>
        </Note>
      ) : (
        <p className={cn("max-w-[68ch] text-sm", BODY)}>
          {state.role === "service-provider" && size.micro === null
            ? "Step 1 has not settled whether you are a microenterprise. Go back and enter the figures: for a service provider, Article 4(5) turns on them."
            : state.role === "service-provider"
              ? "On the figures in step 1 you are not a microenterprise as Article 3(23) defines it."
              : state.role
                ? "This exemption is for services. The role you chose in step 1 deals with products."
                : "Choose your role and enter your size in step 1 to see whether this applies."}
        </p>
      )}

      <h3 className={SECTION_HEADING}>Reasons that do not count</h3>
      <p className={cn("max-w-[68ch]", BODY)}>
        Recitals explain the articles and are not operative provisions. Recital 66 says what a disproportionate
        burden assessment may rest on:
      </p>
      <Quote quote={RECITALS.legitimateReasons} />
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// Step 3
// ---------------------------------------------------------------------------------------------

export function StepCriteria({ state, headingRef }: StepProps) {
  const ratios = annexRatios(state)
  const currency = state.currency || "EUR"
  const criterion1 = annexCriterion(1)
  const criterion2 = annexCriterion(2)
  const criterion3 = annexCriterion(3)
  const netCosts =
    ratios.costs.total === null
      ? ratios.costs.invalid.length > 0
        ? "Not added up: a figure cannot be read"
        : "Nothing entered yet"
      : `${formatAmount(ratios.costs.total)} ${currency}`
  const netCostsDetail =
    ratios.costs.total === null
      ? undefined
      : `Point (a) ${formatAmount(ratios.costs.groups.a)} ${currency} + point (b) ${formatAmount(ratios.costs.groups.b)} ${currency}. Blank elements count as zero.`

  const setCost = (id: CostElementId, value: string) => updateState((current) => ({ ...current, costs: { ...current.costs, [id]: value } }))

  return (
    <section>
      <StepHeading number={3} title="The Annex VI criteria" headingRef={headingRef} />
      <p className={cn("mt-3 max-w-[68ch]", BODY)}>
        Annex VI sets three criteria &ldquo;to carry out and document the assessment&rdquo;. Criteria 1 and 3 are
        ratios, which this step works out from your figures and shows with the arithmetic. Criterion 2 is not a ratio
        and is answered in words.
      </p>
      <Note title="No threshold">
        <p>{NO_THRESHOLD_NOTE}</p>
      </Note>
      {!state.groundBurden ? (
        <Note title="Disproportionate burden is not ticked in step 2" tone="attention">
          <p>
            Annex VI applies to that ground. You can fill this step in, but the record will say the ground was not
            chosen.
          </p>
        </Note>
      ) : null}

      <div className="mt-6 grid max-w-3xl gap-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <TextField
          label="Currency of the figures"
          hint="A code such as EUR."
          value={state.currency}
          maxLength={4}
          narrow
          onChange={(value) => updateState({ currency: cleanCurrency(value) })}
        />
        <TextField
          label="Period the figures cover"
          hint="For example a financial year. Annex VI sets no period. Our suggestion, not a rule in the Directive: use one period for the costs, the overall costs and the turnover, so the ratios compare like with like."
          value={state.period}
          maxLength={SHORT_TEXT_MAX}
          onChange={(period) => updateState({ period })}
        />
      </div>

      <fieldset className={FIELDSET}>
        <legend className={FIELDSET_LEGEND}>Criterion 1: net costs of compliance against overall costs</legend>
        <Quote quote={{ ref: criterion1.ref, text: criterion1.text }} />
        <p className={cn("max-w-[68ch]", BODY)}>
          Annex VI lists nine &ldquo;elements to use to assess the net costs of compliance&rdquo;. Enter a figure for
          each element that applies to the requirements you named in step 1, and leave the others blank. Annex VI
          does not define &ldquo;net&rdquo; and does not say the list is closed, so use the method note to say how you
          arrived at the figures and whether you counted or left out anything else.
        </p>

        {ANNEX_VI_COST_GROUPS.map((group) => (
          <fieldset key={group.id} className="mt-6">
            <legend className={LABEL}>
              {group.label} {asLabel(group.text)}
            </legend>
            <div className="mt-4 space-y-5">
              {group.elements.map((element) => (
                <AmountField
                  key={element.id}
                  label={`${element.label} ${asLabel(element.text)}`}
                  unit={currency}
                  source={`Annex VI, criterion 1, point ${element.point}`}
                  value={state.costs[element.id]}
                  onChange={(value) => setCost(element.id, value)}
                />
              ))}
            </div>
          </fieldset>
        ))}

        <div className="mt-6">
          <Computed label="Net costs of compliance entered: the sum of your figures for the nine elements" value={netCosts} detail={netCostsDetail} />
        </div>

        <TextAreaField
          className="mt-6 max-w-3xl"
          label="How you worked out the net costs"
          hint="Say what you counted, what you left out or deducted, and where each figure comes from, for example a quote or a budget line. Costs you would have had anyway are worth naming."
          value={state.costMethod}
          maxLength={LONG_TEXT_MAX}
          rows={4}
          onChange={(costMethod) => updateState({ costMethod })}
        />

        <p className={cn("mt-6 max-w-[68ch]", BODY)}>
          The other side of the ratio is the overall costs, which criterion 1 gives as &ldquo;operating and capital
          expenditures&rdquo; of &ldquo;manufacturing, distributing or importing the product or providing the
          service&rdquo;.
        </p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <AmountField
            label="Operating expenditure for this product or service"
            unit={currency}
            source="Annex VI, criterion 1"
            value={state.operatingExpenditure}
            onChange={(operatingExpenditure) => updateState({ operatingExpenditure })}
          />
          <AmountField
            label="Capital expenditure for this product or service"
            unit={currency}
            source="Annex VI, criterion 1"
            value={state.capitalExpenditure}
            onChange={(capitalExpenditure) => updateState({ capitalExpenditure })}
          />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Computed
            label="Overall costs: operating plus capital expenditure"
            value={
              ratios.overall.total === null
                ? ratios.overall.unreadable
                  ? "Not added up: a figure cannot be read"
                  : "Nothing entered yet"
                : `${formatAmount(ratios.overall.total)} ${currency}`
            }
            detail={
              ratios.overall.total === null
                ? undefined
                : `${formatAmount(ratios.overall.operating ?? 0)} ${currency} + ${formatAmount(ratios.overall.capital ?? 0)} ${currency}`
            }
          />
          <Computed
            label="Ratio of net costs of compliance to overall costs"
            value={ratios.criterion1 ? formatPercent(ratios.criterion1.value) : "Not worked out yet"}
            detail={
              ratios.criterion1
                ? `${ratioArithmetic(ratios.criterion1, currency)}. An input to your judgement.`
                : ratios.costs.invalid.length > 0 || ratios.overall.unreadable
                  ? "A figure above cannot be read as a number. Correct it to see the ratio."
                  : "It needs the net costs of compliance and overall costs above zero."
            }
          />
        </div>
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={FIELDSET_LEGEND}>Criterion 2: costs and benefits for you against the benefit for persons with disabilities</legend>
        <Quote quote={{ ref: criterion2.ref, text: criterion2.text }} />
        <p className={cn("max-w-[68ch]", BODY)}>
          Annex VI names no ratio here, so the worksheet calculates nothing. Describe each part in words, with figures
          where you have them and where they come from.
        </p>
        <div className="mt-6 max-w-3xl space-y-6">
          <TextAreaField
            label="Estimated costs for you, including production processes and investments"
            source="Annex VI, criterion 2"
            hint="You can refer to the net costs above and add anything criterion 1 does not capture."
            value={state.operatorCosts}
            maxLength={LONG_TEXT_MAX}
            onChange={(operatorCosts) => updateState({ operatorCosts })}
          />
          <TextAreaField
            label="Estimated benefits for you"
            source="Annex VI, criterion 2"
            hint="Any benefit you expect from meeting the requirements. If you expect none, say so and why."
            value={state.operatorBenefits}
            maxLength={LONG_TEXT_MAX}
            onChange={(operatorBenefits) => updateState({ operatorBenefits })}
          />
          <TextAreaField
            label="Estimated benefit for persons with disabilities"
            source="Annex VI, criterion 2"
            hint="What people could do that they cannot do now, and your estimate of how many people that is."
            value={state.benefitForPersons}
            maxLength={LONG_TEXT_MAX}
            onChange={(benefitForPersons) => updateState({ benefitForPersons })}
          />
          <TextAreaField
            label="Amount of use of the product or service"
            source="Annex VI, criterion 2"
            hint="How much this specific product or service is used, over a period you name."
            value={state.amountOfUse}
            maxLength={LONG_TEXT_MAX}
            rows={3}
            onChange={(amountOfUse) => updateState({ amountOfUse })}
          />
          <TextAreaField
            label="Frequency of use of the product or service"
            source="Annex VI, criterion 2"
            hint="How often people use it."
            value={state.frequencyOfUse}
            maxLength={LONG_TEXT_MAX}
            rows={3}
            onChange={(frequencyOfUse) => updateState({ frequencyOfUse })}
          />
          <TextAreaField
            label="Estimated benefit for persons with functional limitations (optional)"
            source="Article 14(7) and Recital 4"
            hint="Not a criterion in Annex VI as it stands. Article 14(7) tells the Commission to take these benefits into account if it specifies the criteria further. Recital 4 gives elderly persons, pregnant women and persons travelling with luggage as examples."
            value={state.benefitFunctionalLimitations}
            maxLength={LONG_TEXT_MAX}
            rows={3}
            onChange={(benefitFunctionalLimitations) => updateState({ benefitFunctionalLimitations })}
          />
        </div>
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={FIELDSET_LEGEND}>Criterion 3: net costs of compliance against net turnover</legend>
        <Quote quote={{ ref: criterion3.ref, text: criterion3.text }} />
        <p className={cn("max-w-[68ch]", BODY)}>
          Annex VI lists the same cost elements under this criterion as under criterion 1, so the net costs you
          entered above are used again. The turnover is that &ldquo;of the economic operator&rdquo;, where criterion
          1 speaks of the costs of the product or service.
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <Computed label="Net costs of compliance entered, from criterion 1" value={netCosts} />
          <AmountField
            label="Net turnover of the economic operator"
            unit={currency}
            source="Annex VI, criterion 3"
            hint="Our suggestion, not a rule in the Directive: use the same period as the costs."
            value={state.netTurnover}
            onChange={(netTurnover) => updateState({ netTurnover })}
          />
        </div>
        <div className="mt-6 max-w-xl">
          <Computed
            label="Ratio of net costs of compliance to net turnover"
            value={ratios.criterion3 ? formatPercent(ratios.criterion3.value) : "Not worked out yet"}
            detail={
              ratios.criterion3
                ? `${ratioArithmetic(ratios.criterion3, currency)}. An input to your judgement.`
                : ratios.costs.invalid.length > 0 || ratios.netTurnoverUnreadable
                  ? "A figure above cannot be read as a number. Correct it to see the ratio."
                  : "It needs the net costs of compliance and a net turnover above zero."
            }
          />
        </div>
      </fieldset>

      <p className={cn("mt-6 max-w-[68ch] text-sm", BODY)}>
        Article 14(7) lets the Commission adopt delegated acts that specify these criteria further. We found none as of{" "}
        {DIRECTIVE.textCheckedLabel}. The notes under the worksheet say where we looked.
      </p>
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// Step 4
// ---------------------------------------------------------------------------------------------

export function StepConclusion({ state, headingRef }: StepProps) {
  const ratios = annexRatios(state)
  const currency = state.currency || "EUR"
  const size = sizeOf(state)

  return (
    <section>
      <StepHeading number={4} title="Your reasoning and conclusion" headingRef={headingRef} />
      <p className={cn("mt-3 max-w-[68ch]", BODY)}>
        The assessment is yours to make. Article 14(2) says economic operators carry it out, and the authorities review
        it afterwards. Everything in this step is free text. The worksheet does not suggest, score or check a
        conclusion, and it never says whether a burden is disproportionate.
      </p>

      <h3 className={SECTION_HEADING}>What you have entered so far</h3>
      <dl className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-300 dark:divide-slate-800 dark:border-slate-700">
        {[
          ["Ground assessed", groundsLabel(state)],
          ["Size", sizeSummary(size)],
          [
            "Funding for accessibility from other sources (Article 14(6))",
            state.funding === "yes" ? "Yes" : state.funding === "no" ? "No" : state.funding === "unsure" ? "Not sure" : "Not answered",
          ],
          [
            "Criterion 1: net costs to overall costs",
            ratios.criterion1 ? `${formatPercent(ratios.criterion1.value)} (${ratioArithmetic(ratios.criterion1, currency)})` : "Not worked out",
          ],
          [
            "Criterion 3: net costs to net turnover",
            ratios.criterion3 ? `${formatPercent(ratios.criterion3.value)} (${ratioArithmetic(ratios.criterion3, currency)})` : "Not worked out",
          ],
        ].map(([label, value]) => (
          <div key={label} className="grid gap-1 p-3 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm font-semibold text-slate-900 dark:text-white">{label}</dt>
            <dd className="break-words text-sm leading-6 text-slate-700 dark:text-slate-300">{value}</dd>
          </div>
        ))}
      </dl>
      <p className={HINT}>{NO_THRESHOLD_NOTE}</p>

      <h3 className={SECTION_HEADING}>How the exception is meant to work</h3>
      <p className={cn("mt-2 max-w-[68ch]", BODY)}>
        Article 14(1) says the requirements apply &ldquo;only to the extent that&rdquo; compliance does not cause a
        fundamental alteration or a disproportionate burden. Recitals are not operative provisions, but they explain
        the article. Recital 64 covers both grounds:
      </p>
      <Quote quote={RECITALS.bothGrounds} />
      {state.groundBurden ? (
        <>
          <p className={cn("mt-2 max-w-[68ch]", BODY)}>
            Recital 66 is about disproportionate burden, the ground you ticked. These three sentences say what an
            assessment of it should show:
          </p>
          <Quote quote={RECITALS.excessiveBurden} />
          <Quote quote={RECITALS.strictlyNecessary} />
          <Quote quote={RECITALS.asAccessibleAsPossible} />
        </>
      ) : null}

      <h3 className={SECTION_HEADING}>What the authorities check</h3>
      <Quote quote={{ ref: ARTICLE_19_2.ref, text: ARTICLE_19_2.text }} points={ARTICLE_19_2.points} />
      <p className={cn("max-w-[68ch] text-sm", BODY)}>
        That paragraph is about products. For services, Article 23(1)(a) tells Member States to have procedures to
        &ldquo;{ARTICLE_23_1_A.text.replace(/;$/, "")}&rdquo;.
      </p>

      <h3 className={SECTION_HEADING}>In your own words</h3>
      <div className="mt-4 max-w-3xl space-y-6">
        {!state.groundAlteration && !state.groundBurden ? (
          <Note tone="attention">
            <p>No ground is ticked in step 2. Tick one there to get the reasoning field that goes with it.</p>
          </Note>
        ) : null}
        {state.groundAlteration ? (
          <TextAreaField
            label="Fundamental alteration: your reasoning"
            source="Article 14(1)(a)"
            hint="Say what change compliance would require, and why that change would alter the basic nature of the product or service."
            value={state.alterationReasoning}
            maxLength={LONG_TEXT_MAX}
            rows={6}
            onChange={(alterationReasoning) => updateState({ alterationReasoning })}
          />
        ) : null}
        {state.groundBurden ? (
          <TextAreaField
            label="Disproportionate burden: your reasoning on the Annex VI criteria"
            source="Article 14(2) and Annex VI"
            hint="Go through criteria 1, 2 and 3 in turn, using the figures and estimates from step 3, and say what you make of each."
            value={state.reasoning}
            maxLength={LONG_TEXT_MAX}
            rows={8}
            onChange={(reasoning) => updateState({ reasoning })}
          />
        ) : null}
        <TextAreaField
          label="Your conclusion"
          source="Article 14(2)"
          hint="Which requirements you conclude you cannot fully meet, for which product or service, and on which ground."
          value={state.conclusion}
          maxLength={LONG_TEXT_MAX}
          rows={5}
          onChange={(conclusion) => updateState({ conclusion })}
        />
        <TextAreaField
          label="How far you will still meet the requirements"
          source={state.groundBurden ? "Article 14(1) and Recital 66" : "Article 14(1)"}
          hint="Article 14(1) limits the requirements only to the extent of the alteration or the burden. Say what you will still do, and which requirements you will meet in full."
          value={state.extentStillMet}
          maxLength={LONG_TEXT_MAX}
          rows={5}
          onChange={(extentStillMet) => updateState({ extentStillMet })}
        />
        <TextField
          className="max-w-xl"
          label="Who carried out the assessment (optional)"
          hint="A name or a role."
          value={state.assessor}
          maxLength={SHORT_TEXT_MAX}
          onChange={(assessor) => updateState({ assessor })}
        />
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// Step 5
// ---------------------------------------------------------------------------------------------

export function StepRecordKeeping({ state, headingRef }: StepProps) {
  const deals = dealsWith(state)
  const review = reviewDate(state)
  const paragraph5 = article14("5")
  const paragraph8 = article14("8")
  const supplied = deals === "product" ? "the product was last made available on the market" : deals === "service" ? "the service was last provided" : "the product was last made available on the market, or the service was last provided"

  return (
    <section>
      <StepHeading number={5} title="Keeping the record" headingRef={headingRef} />
      <p className={cn("mt-3 max-w-[68ch]", BODY)}>
        Article 14 says what to keep, for how long, when to assess again and whom to tell. What applies depends on the
        role and size you entered in step 1 and the ground you ticked in step 2.
      </p>

      {isMicroServiceProvider(state) ? (
        <Note title="On the figures in step 1, Article 4(5) applies to you" tone="attention">
          <Quote quote={ARTICLE_4_5} />
          <p>
            You entered a microenterprise providing services. The worksheet therefore states no documentation,
            retention or renewal duty in this step and works out no date under Article 14(5)(c). The quotations below
            show what Article 14 says to the operators it binds. You can still date the assessment and choose a
            review date of your own. The size test has limits, which step 1 explains.
          </p>
        </Note>
      ) : null}

      <h3 className={SECTION_HEADING}>Date and documentation</h3>
      <DateField
        className="mt-4"
        label="Date of the assessment"
        hint="The day the assessment was completed."
        value={state.assessmentDate}
        onChange={(assessmentDate) => updateState({ assessmentDate })}
        onToday={() => updateState({ assessmentDate: toIsoDate(new Date()) })}
      />
      <Quote quote={article14("3")} />
      {isMicroDealingWithProducts(state) ? <Quote quote={article14("4")} /> : null}
      <p className={cn("max-w-[68ch]", BODY)}>{documentationDuty(state)}</p>

      <h3 className={SECTION_HEADING}>How long to keep it</h3>
      <DateField
        className="mt-4"
        label={`Date ${supplied} (optional)`}
        source="Article 14(3)"
        hint="Leave blank while you still supply it."
        value={state.lastSuppliedDate}
        notice={retentionCheck(state)}
        onChange={(lastSuppliedDate) => updateState({ lastSuppliedDate })}
      />
      <p className={cn("mt-3 max-w-[68ch]", BODY)}>{retentionText(state)}</p>

      <h3 className={SECTION_HEADING}>When to assess again</h3>
      <Quote quote={paragraph5} points={paragraph5.points} />
      <p className={cn("max-w-[68ch]", BODY)}>{renewalText(state)}</p>
      <DateField
        className="mt-4"
        label="Your own review date (optional)"
        hint={
          renewalRuleApplies(state)
            ? "An earlier date of your choosing, for example before a planned redesign. Five years after the assessment date is the Directive's limit, so the worksheet accepts nothing later. Check whether the national law that applies to you sets a shorter one."
            : "The worksheet works out no date for this assessment. Choose one if you want a reminder."
        }
        value={state.ownReviewDate}
        error={review.error}
        notice={review.note}
        onChange={(ownReviewDate) => updateState({ ownReviewDate })}
      />
      <div className="mt-4 max-w-xl">
        <Computed
          label="Review by"
          value={review.date ? formatDate(review.date) : "No date"}
          detail={reviewText(state)}
        />
      </div>
      <p className={HINT}>
        Five years is counted to the same calendar date, with 29 February moving to 28 February. National law may
        count periods differently. The record page gives you this date as a calendar file.
      </p>

      <h3 className={SECTION_HEADING}>Who must be told</h3>
      <Quote quote={paragraph8} more={paragraph8.subparagraphs} />
      <p className={cn("max-w-[68ch]", BODY)}>{informText(state)}</p>
      {sizeOf(state).micro !== true ? (
        <>
          <p className={cn("mt-4 max-w-[68ch]", BODY)}>
            Recital 68 separates the two things an authority can receive: the information that you rely on the
            exception, which you send, and a copy of the assessment, which you provide when asked.
          </p>
          <Quote quote={RECITALS.informAuthorities} />
        </>
      ) : null}
      <p className={cn("mt-2 max-w-[68ch] text-sm", BODY)}>
        The Directive does not name the authorities or say how to send the information. Each Member State designates
        its own authorities, so check its national law and what the authority itself publishes.
      </p>
      <div className="mt-4 max-w-3xl space-y-6">
        <TextAreaField
          label={deals === "product" ? "Member States where the product is placed on the market" : deals === "service" ? "Member States where the service is provided" : "Member States where the product is placed on the market or the service is provided"}
          source="Article 14(8)"
          value={state.memberStates}
          maxLength={LONG_TEXT_MAX}
          rows={2}
          onChange={(memberStates) => updateState({ memberStates })}
        />
        <TextAreaField
          label="Authorities you have informed, or will inform"
          source="Article 14(8)"
          value={state.authorities}
          maxLength={LONG_TEXT_MAX}
          rows={3}
          onChange={(authorities) => updateState({ authorities })}
        />
        <DateField
          label="Date you sent the information (optional)"
          source="Article 14(8)"
          value={state.informedDate}
          onChange={(informedDate) => updateState({ informedDate })}
        />
      </div>

      {deals === "product" ? (
        <>
          <h3 className={SECTION_HEADING}>For products: the declaration and the technical documentation</h3>
          <p className={cn("mt-2 max-w-[68ch]", BODY)}>
            Where a product is concerned, the Directive also ties Article 14 to the EU declaration of conformity and
            to the technical documentation the manufacturer draws up.
          </p>
          <Quote quote={ARTICLE_16_1_EXCEPTION} />
          <Quote quote={ANNEX_IV_2_TECHNICAL_DOCUMENTATION} />
        </>
      ) : null}

      <Note title="National rules can add to this">
        <p>
          You are bound by the national law that transposes the Directive in each Member State where you place the
          product or provide the service. It names the authority, sets the penalties, can add procedure and can
          differ from the Directive in substance. See the
          section on national rules under the worksheet, our page on{" "}
          <Link href="/compliance/eaa-ireland" className={LINK}>
            the EAA in Ireland
          </Link>{" "}
          and the{" "}
          <Link href="/research/eaa-penalties" className={LINK}>
            penalties by Member State
          </Link>
          .
        </p>
      </Note>
    </section>
  )
}
