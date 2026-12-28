/**
 * Facts about the IAAP CPACC and WAS exams, used by the certification guides, the study guides and
 * the free practice tests. One place, so a new fee or date is changed once.
 *
 * Read from IAAP's own pages, its Professional Certification Handbook (January 2026) and its Policy
 * Guide (April 2025). Fees and dates change: read every source again before moving the date forward.
 * Where IAAP's own pages disagree (retakes in a year, notice for rescheduling), the guides say so.
 */

export interface IaapFee { standard: number; member: number; emerging: number }

export interface IaapExam {
  code: "CPACC" | "WAS"
  name: string
  questions: number
  minutes: number
  /** Share of the exam for domains one, two and three, in percent. */
  weights: [number, number, number]
  domains: [string, string, string]
  fee: IaapFee
  retakeFee: IaapFee
  languages: string
  experience: string
  /** Education credits needed in each three-year period. */
  renewalCredits: number
  bodyOfKnowledge: string
  bodyOfKnowledgeUrl: string
  page: string
  contentOutline: string
  sampleQuestions: string
  sampleCount: number
  /** Our own pages about this exam. */
  guide: string
  studyGuide: string
  practiceTest: string
  checkedText: string
}

export const IAAP_CHECKED_ON = "2026-12-29"
const checkedText = "29 December 2026"
const site = "https://www.accessibilityassociation.org"

export const IAAP_SOURCES = {
  handbook: `${site}/sfsites/c/resource/CertHandbookV2`,
  policyGuide: `${site}/sfsites/c/resource/CertHandbook2025`,
  dates: `${site}/exam-session-dates`,
  cpwa: `${site}/cpwa`,
  rescheduling: `${site}/exam-rescheduling-cancellation`,
  applications: `${site}/professional-certification-applications`,
  examFaq: `${site}/exam-faq`,
  maintain: `${site}/certification-maintain`,
}

export const IAAP_EXAMS: Record<"CPACC" | "WAS", IaapExam> = {
  CPACC: {
    code: "CPACC",
    name: "Certified Professional in Accessibility Core Competencies",
    questions: 100,
    minutes: 120,
    weights: [40, 40, 20],
    domains: ["Disabilities, Challenges, and Assistive Technologies", "Accessibility and Universal Design", "Standards, Laws, and Management Strategies"],
    fee: { standard: 510, member: 410, emerging: 170 },
    retakeFee: { standard: 315, member: 255, emerging: 100 },
    languages: "English and German",
    experience: "One year of experience in accessibility, or a new or changing role with some responsibility for it",
    renewalCredits: 45,
    bodyOfKnowledge: "October 2023, version 4.0",
    bodyOfKnowledgeUrl: `${site}/sfsites/c/resource/CPACCBoK`,
    page: `${site}/cpacc`,
    contentOutline: `${site}/cpacc-certification-content-outline`,
    sampleQuestions: `${site}/cpacc-sample-exam-questions`,
    sampleCount: 10,
    guide: "/guides/cpacc-certification",
    studyGuide: "/guides/cpacc-study-guide",
    practiceTest: "/courses/cpacc-crash-course/practice-test",
    checkedText,
  },
  WAS: {
    code: "WAS",
    name: "Web Accessibility Specialist",
    questions: 75,
    minutes: 120,
    weights: [40, 40, 20],
    domains: ["Creating Accessible Web Solutions", "Identify Accessibility Issues in Web Solutions", "Remediating Issues in Web Solutions"],
    fee: { standard: 555, member: 455, emerging: 225 },
    retakeFee: { standard: 330, member: 270, emerging: 110 },
    languages: "English, German and Spanish",
    experience: "Three to five years of hands-on work writing, testing and fixing accessible code",
    renewalCredits: 35,
    bodyOfKnowledge: "October 2024, version 2.3",
    bodyOfKnowledgeUrl: `${site}/sfsites/c/resource/WASBoK_PDF`,
    page: `${site}/was-exam`,
    contentOutline: `${site}/was-credential-content-outline`,
    sampleQuestions: `${site}/was-sample-exam-questions`,
    sampleCount: 8,
    guide: "/guides/was-certification",
    studyGuide: "/guides/was-study-guide",
    practiceTest: "/courses/was-crash-course/practice-test",
    checkedText,
  },
}

export interface IaapSession {
  name: string
  exams: string
  applyFrom: string
  /** Applications close at 5 pm US Eastern Time. */
  applyBy: string
  payBy: string
  results: string
}

/** One list for every IAAP exam. Read from the exam session dates page. */
export const IAAP_SESSIONS: IaapSession[] = [
  { name: "January/February", exams: "January 20 to February 17", applyFrom: "January 6", applyBy: "January 20", payBy: "January 27", results: "March 17 to 31" },
  { name: "March/April", exams: "March 17 to April 14", applyFrom: "March 3", applyBy: "March 17", payBy: "March 24", results: "May 19 to June 2" },
  { name: "May/June", exams: "May 19 to June 16", applyFrom: "May 5", applyBy: "May 19", payBy: "May 26", results: "July 14 to 28" },
  { name: "July/August", exams: "July 14 to August 11", applyFrom: "June 30", applyBy: "July 14", payBy: "July 21", results: "September 8 to 22" },
  { name: "September/October", exams: "September 8 to October 6", applyFrom: "August 25", applyBy: "September 8", payBy: "September 15", results: "November 3 to 17" },
  { name: "November/December", exams: "November 10 to December 8", applyFrom: "October 27", applyBy: "November 10", payBy: "November 17", results: "January 5 to 19, 2028" },
]

/** Education credits for holding both, as a Certified Professional in Web Accessibility. */
export const CPWA_RENEWAL_CREDITS = 55
/** To renew after three years. Members with no gap in their membership pay nothing. */
export const IAAP_RENEWAL_FEE = { standard: 200, emerging: 75 }

export const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`
