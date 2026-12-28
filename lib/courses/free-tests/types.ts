/** A question of a free public practice test. Written for the public site: never one from a paid course. */
export interface FreeTestQuestion {
  id: string
  /** Exam domain. */
  d: 1 | 2 | 3
  topic: string
  stem: string
  code?: string
  options: [string, string, string, string]
  answer: 0 | 1 | 2 | 3
  exp: string
  /** Place in IAAP's Body of Knowledge, and the printed page. */
  ref: string
  page: string
  sources?: Array<{ title: string; url: string }>
}

export interface FreeTest {
  /** Course slug the test belongs to. */
  slug: "cpacc-crash-course" | "was-crash-course"
  exam: "CPACC" | "WAS"
  /** Standard time, at the pace of the real exam. */
  minutes: number
  domains: Record<1 | 2 | 3, string>
  questions: FreeTestQuestion[]
}
