"use client"

import { useState, useEffect, useId, useRef } from "react"
import { flushSync } from "react-dom"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  Keyboard,
  Eye,
  SkipForward,
  Focus,
  ArrowLeftRight,
  Lock,
  Maximize2,
  Settings,
  CheckSquare,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle,
  Info,
  ChevronDown,
  Download,
} from "lucide-react"

// ---------------------------------------------------------------------------
// Inline helper: CodeBlock
// ---------------------------------------------------------------------------
function CodeBlock({
  code,
  language = "typescript",
  title,
  variant,
}: {
  code: string
  language?: string
  title?: string
  variant?: "good" | "bad" | "neutral"
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      return // Nothing was copied, so do not say it was.
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div
      className={cn(
        "relative rounded-lg overflow-hidden border my-4",
        variant === "good"
          ? "border-green-300 dark:border-green-700"
          : variant === "bad"
            ? "border-red-300 dark:border-red-700"
            : "border-slate-200 dark:border-slate-700"
      )}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-2 bg-slate-800">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {variant === "good" && (
            <Badge className="bg-green-700 text-white text-xs hover:bg-green-700">
              &#10003; Accessible
            </Badge>
          )}
          {variant === "bad" && (
            <Badge className="bg-red-600 text-white text-xs">
              &#10007; Inaccessible
            </Badge>
          )}
          <span className="min-w-0 text-sm text-slate-300 [overflow-wrap:anywhere]">{title || language}</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={copy}
          className="shrink-0 text-slate-300 hover:text-white h-7"
        >
          {copied ? (
            <Check className="h-3 w-3" />
          ) : (
            <Copy className="h-3 w-3" />
          )}
          <span className="ml-1 text-xs">
            {copied ? "Copied" : "Copy"}
            <span className="sr-only"> {title || language}</span>
          </span>
        </Button>
        <span role="status" className="sr-only">
          {copied ? `Copied ${title || language}` : ""}
        </span>
      </div>
      <pre tabIndex={0} className="p-4 bg-slate-900 text-slate-100 overflow-x-auto text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
        <code>{code}</code>
      </pre>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Inline helper: DemoContainer
// ---------------------------------------------------------------------------
function DemoContainer({
  title,
  instructions,
  children,
}: {
  title: string
  instructions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="border-2 border-blue-200 dark:border-blue-800 rounded-xl p-6 bg-blue-50/50 dark:bg-blue-950/20 my-6">
      <div className="flex items-center gap-2 mb-2">
        <Badge
          variant="outline"
          className="text-blue-600 dark:text-blue-400 border-blue-300"
        >
          Interactive Demo
        </Badge>
      </div>
      {instructions && (
        <p className="text-sm text-blue-700 dark:text-blue-300 mb-4 flex items-center gap-2">
          <Info className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>{instructions}</span>
        </p>
      )}
      <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-blue-100 dark:border-blue-900">
        {children}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Inline helper: InfoBox
// ---------------------------------------------------------------------------
function InfoBox({
  children,
  variant = "info",
}: {
  children: React.ReactNode
  variant?: "info" | "warning" | "success"
}) {
  const styles = {
    info: "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200",
    warning:
      "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200",
    success:
      "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200",
  }
  return (
    <div className={cn("rounded-lg border p-4 my-4 text-sm", styles[variant])}>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// TOC sections
// ---------------------------------------------------------------------------
const sections = [
  { id: "introduction", title: "Introduction", icon: Keyboard },
  { id: "fundamentals", title: "Fundamentals", icon: Eye },
  { id: "skip-links", title: "Skip Links", icon: SkipForward },
  { id: "focus-management", title: "Focus Management", icon: Focus },
  { id: "roving-tabindex", title: "Roving Tabindex", icon: ArrowLeftRight },
  { id: "keyboard-traps", title: "Keyboard Traps", icon: Lock },
  { id: "focus-trapping", title: "Modal Focus Trapping", icon: Maximize2 },
  { id: "custom-widgets", title: "Custom Widgets", icon: Settings },
  { id: "testing-checklist", title: "Testing Checklist", icon: CheckSquare },
]

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export interface KeyboardGuideDisabilityFact {
  /** For example "28.7%". */
  percentLabel: string
  /** For example "73.4 million". */
  adultsLabel: string
  dataYear: number
  /** The page on this site that holds the dataset. */
  sourceRoute: string
}

interface KeyboardGuideClientProps {
  /**
   * US disability prevalence, passed in from the server page so the figure
   * comes from lib/data/site-facts.ts and is not retyped here.
   */
  disability: KeyboardGuideDisabilityFact
}

export default function KeyboardGuideClient({ disability }: KeyboardGuideClientProps) {
  const [activeSection, setActiveSection] = useState("introduction")
  const [checklistState, setChecklistState] = useState<Record<number, boolean>>(
    {}
  )

  // ---- Intersection Observer for active section tracking ----
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      { rootMargin: "-20% 0px -75% 0px", threshold: 0 }
    )

    for (const section of sections) {
      const el = document.getElementById(section.id)
      if (el) observer.observe(el)
    }

    return () => observer.disconnect()
  }, [])

  // ---- Checklist helpers ----
  const toggleChecklist = (index: number) => {
    setChecklistState((prev) => ({ ...prev, [index]: !prev[index] }))
  }

  const checklistItems = [
    "Can you Tab to all interactive elements?",
    "Is the tab order logical and follows visual layout?",
    "Are focus indicators clearly visible?",
    "Can you activate buttons with Enter or Space, and links with Enter?",
    "Can you navigate custom widgets with arrow keys?",
    "Is the page free of keyboard traps?",
    "Do modals trap and return focus correctly?",
    "Do skip navigation links work?",
    "Can you access all content without a mouse?",
    "Does focus move correctly for dynamic content?",
  ]

  const downloadChecklist = async () => {
    try {
      const { default: jsPDF } = await import("jspdf")
      const doc = new jsPDF()

      doc.setFontSize(18)
      doc.text("Keyboard Accessibility Testing Checklist", 20, 20)

      doc.setFontSize(10)
      doc.setTextColor(100, 100, 100)
      doc.text("Source: accessibility.build/guides/keyboard-accessibility", 20, 28)

      doc.setFontSize(12)
      doc.setTextColor(0, 0, 0)
      checklistItems.forEach((item, i) => {
        const yPos = 40 + i * 12
        const mark = checklistState[i] ? "[x]" : "[ ]"
        doc.text(`${mark}  ${i + 1}. ${item}`, 20, yPos)
      })

      const instructionsY = 40 + checklistItems.length * 12 + 10
      doc.setFontSize(10)
      doc.setTextColor(80, 80, 80)
      doc.text("Instructions:", 20, instructionsY)
      doc.text(
        "- Disconnect your mouse before testing",
        20,
        instructionsY + 8
      )
      doc.text(
        "- Navigate the entire page using only keyboard",
        20,
        instructionsY + 16
      )
      doc.text(
        "- Key commands: Tab, Shift+Tab, Enter, Space, Arrow keys, Escape",
        20,
        instructionsY + 24
      )
      doc.text("- Mark each item as you verify it", 20, instructionsY + 32)

      doc.setFontSize(8)
      doc.setTextColor(150, 150, 150)
      doc.text("Generated by Accessibility.build", 20, instructionsY + 48)

      doc.save("keyboard-accessibility-checklist.pdf")
    } catch {
      // Fallback to plain text download if jsPDF is not available
      const text = [
        "KEYBOARD ACCESSIBILITY TESTING CHECKLIST",
        "=========================================",
        "Source: accessibility.build/guides/keyboard-accessibility",
        "",
        ...checklistItems.map(
          (item, i) =>
            `${checklistState[i] ? "[x]" : "[ ]"} ${i + 1}. ${item}`
        ),
        "",
        "Instructions:",
        "- Disconnect your mouse before testing",
        "- Navigate the entire page using only keyboard",
        "- Key commands: Tab, Shift+Tab, Enter, Space, Arrow keys, Escape",
        "- Mark each item as you verify it",
        "",
        "Generated by Accessibility.build",
      ].join("\n")

      const blob = new Blob([text], { type: "text/plain" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "keyboard-accessibility-checklist.txt"
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  // ===========================================================================
  // Skip Link Demo
  // ===========================================================================
  const skipLinkMainRef = useRef<HTMLDivElement>(null)
  const [skipLinkVisible, setSkipLinkVisible] = useState(false)

  // ===========================================================================
  // Focus Management Demo
  // ===========================================================================
  const [fmItems, setFmItems] = useState(["Item 1", "Item 2", "Item 3"])
  const [fmLoading, setFmLoading] = useState(false)
  const [fmFirstNew, setFmFirstNew] = useState<number | null>(null)
  const fmNewItemRef = useRef<HTMLLIElement>(null)
  const fmButtonRef = useRef<HTMLButtonElement>(null)

  // Once new items are on the page, focus the first of them.
  useEffect(() => {
    if (fmFirstNew !== null) fmNewItemRef.current?.focus()
  }, [fmFirstNew])

  const loadMoreItems = () => {
    // Not the disabled attribute: that would drop focus while the items load.
    if (fmLoading) return
    setFmLoading(true)
    setTimeout(() => {
      const count = fmItems.length
      setFmItems([...fmItems, `Item ${count + 1}`, `Item ${count + 2}`, `Item ${count + 3}`])
      setFmLoading(false)
      // Somebody who has moved on while waiting is left where they are.
      const at = document.activeElement
      if (at === fmButtonRef.current || at === document.body) setFmFirstNew(count)
    }, 500)
  }

  // ===========================================================================
  // Roving Tabindex Demo
  // ===========================================================================
  const [rovingActive, setRovingActive] = useState(0)
  const [rovingPressed, setRovingPressed] = useState<string[]>([])
  const rovingRefs = useRef<(HTMLButtonElement | null)[]>([])
  const rovingItems = ["Bold", "Italic", "Underline", "Strikethrough"]

  const handleRovingKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const last = rovingItems.length - 1
    const moves: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }
    const to = moves[e.key]
    if (to === undefined) return
    e.preventDefault()
    rovingRefs.current[to]?.focus()
  }

  const toggleRoving = (item: string) =>
    setRovingPressed((on) =>
      on.includes(item) ? on.filter((x) => x !== item) : [...on, item]
    )

  // ===========================================================================
  // Keyboard Trap Demo
  // ===========================================================================
  const [trapActive, setTrapActive] = useState(false)
  const trapInputRef = useRef<HTMLInputElement>(null)
  const trapButtonRef = useRef<HTMLButtonElement>(null)
  const trapInputId = useId()
  const noTrapInputId = useId()

  // Both swaps remove the control you just used, so each one places focus.
  const activateTrap = () => {
    flushSync(() => setTrapActive(true))
    trapInputRef.current?.focus()
  }
  const releaseTrap = () => {
    flushSync(() => setTrapActive(false))
    trapButtonRef.current?.focus()
  }

  const handleTrapKeyDown = (e: React.KeyboardEvent) => {
    if (!trapActive) return
    if (e.key === "Tab" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault() // This IS the trap
    } else if (e.key === "Escape") {
      releaseTrap()
    }
  }

  // ===========================================================================
  // Modal Focus Trapping Demo
  // ===========================================================================
  const modalRef = useRef<HTMLDialogElement>(null)
  const modalTriggerRef = useRef<HTMLButtonElement>(null)
  const modalTitleId = useId()
  const modalInputId = useId()
  const closeModal = () => modalRef.current?.close()

  // Escape, the inert page and the move into the dialog come from showModal().
  // This only wraps Tab, so it does not visit the browser's toolbar on the way.
  const handleModalKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || e.ctrlKey || e.metaKey) return
    const controls = modalRef.current?.querySelectorAll<HTMLElement>(
      "button:not([disabled]), input:not([disabled])"
    )
    if (!controls?.length) return
    const first = controls[0]
    const last = controls[controls.length - 1]
    const at = document.activeElement
    if (e.shiftKey && (at === first || at === modalRef.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && at === last) {
      e.preventDefault()
      first.focus()
    }
  }

  // ===========================================================================
  // Render
  // ===========================================================================
  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-8">
          {/* ---------------------------------------------------------------- */}
          {/* TOC Sidebar                                                       */}
          {/* ---------------------------------------------------------------- */}
          <nav aria-label="On this page" className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 px-3">
                On This Page
              </h2>
              <ul className="space-y-1">
                {sections.map((section) => {
                  const Icon = section.icon
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        aria-current={activeSection === section.id ? "true" : undefined}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-all",
                          activeSection === section.id
                            ? "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-medium border-l-2 border-blue-600"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        )}
                      >
                        <Icon className="h-4 w-4 flex-shrink-0" />
                        {section.title}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>

          {/* ---------------------------------------------------------------- */}
          {/* Main Content                                                      */}
          {/* ---------------------------------------------------------------- */}
          <div className="flex-1 min-w-0 max-w-4xl">
            {/* ============================================================ */}
            {/* 1. INTRODUCTION                                                */}
            {/* ============================================================ */}
            <section id="introduction" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <Keyboard className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Introduction
                </h2>
              </div>

              <div className="prose prose-slate dark:prose-invert max-w-none space-y-4">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-lg">
                  Keyboard accessibility means every feature on your website
                  can be reached and operated with a keyboard alone, with no
                  mouse or touch input. According to the CDC,{" "}
                  <strong>
                    {disability.percentLabel} of adults in the United States
                  </strong>
                  , about {disability.adultsLabel} people, reported a
                  disability in {disability.dataYear} (see our{" "}
                  <Link href={disability.sourceRoute}>
                    disability statistics
                  </Link>{" "}
                  for the breakdown by type). Some of them cannot use a
                  pointing device at all and depend entirely on keyboard
                  navigation to use the web.
                </p>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  The reach of keyboard accessibility extends far beyond users
                  with permanent disabilities. Power users prefer keyboard
                  shortcuts for speed and efficiency. On a computer, most screen
                  reader users navigate from the keyboard (on a phone they mostly
                  use touch gestures). People with temporary injuries, such as a
                  broken arm, or with repetitive strain injury also depend on
                  keyboard access. By building keyboard-accessible
                  interfaces, you serve all of these groups simultaneously.
                </p>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  The Web Content Accessibility Guidelines (WCAG) encode these
                  requirements into specific, testable success criteria. The
                  four most directly relevant are:{" "}
                  <strong>2.1.1 Keyboard</strong> (all functionality must be
                  operable via keyboard),{" "}
                  <strong>2.1.2 No Keyboard Trap</strong> (focus can always be
                  moved away from any component),{" "}
                  <strong>2.4.3 Focus Order</strong> (navigation sequence must
                  be logical and meaningful), and{" "}
                  <strong>2.4.7 Focus Visible</strong> (people using a keyboard
                  must be able to see which element has focus). This guide covers
                  all four in depth, with interactive demos and copy-ready
                  code examples.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">
                <Card className="border-slate-200 dark:border-slate-700">
                  <CardContent className="pt-4 pb-4 text-center">
                    <Badge className="bg-blue-600 text-white text-xs mb-2">
                      Level A
                    </Badge>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      2.1.1
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Keyboard
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 dark:border-slate-700">
                  <CardContent className="pt-4 pb-4 text-center">
                    <Badge className="bg-blue-600 text-white text-xs mb-2">
                      Level A
                    </Badge>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      2.1.2
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No Keyboard Trap
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 dark:border-slate-700">
                  <CardContent className="pt-4 pb-4 text-center">
                    <Badge className="bg-blue-600 text-white text-xs mb-2">
                      Level A
                    </Badge>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      2.4.3
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Focus Order
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 dark:border-slate-700">
                  <CardContent className="pt-4 pb-4 text-center">
                    <Badge className="bg-yellow-700 text-white text-xs mb-2 hover:bg-yellow-700">
                      Level AA
                    </Badge>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      2.4.7
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Focus Visible
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* ============================================================ */}
            {/* 2. FUNDAMENTALS                                                */}
            {/* ============================================================ */}
            <section id="fundamentals" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <Eye className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Fundamentals
                </h2>
              </div>

              <div className="space-y-8">
                {/* Tab Order */}
                <div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">
                    Tab Order
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
                    When a user presses the Tab key, the browser moves focus to
                    the next focusable element in the <strong>DOM order</strong>,
                    the order elements appear in your HTML source. (Safari on a
                    Mac skips links and buttons unless &ldquo;Press Tab to
                    highlight each item on a webpage&rdquo; is turned on in its
                    Advanced settings; until then, use Option+Tab.) This is
                    why your source order should match your visual layout. Using
                    CSS to visually rearrange elements (via{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      flexbox order
                    </code>
                    ,{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      grid positioning
                    </code>
                    , or{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      absolute positioning
                    </code>
                    ) without matching the DOM order creates a disorienting
                    experience for keyboard users.
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
                    The{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      tabindex
                    </code>{" "}
                    attribute controls how elements participate in the tab
                    sequence. Use{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      tabindex=&quot;0&quot;
                    </code>{" "}
                    to add a custom control to the natural tab order.
                    Use{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      tabindex=&quot;-1&quot;
                    </code>{" "}
                    to make an element focusable via JavaScript but not via Tab.
                    Never use positive values like{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      tabindex=&quot;5&quot;
                    </code>
                    , because they override the natural DOM order and create an
                    unpredictable tab sequence that is hard to maintain.
                  </p>
                  <InfoBox variant="warning">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Never use positive tabindex values.</strong> They
                        override the natural tab order and make maintenance
                        extremely difficult. Stick to{" "}
                        <code className="font-mono">0</code> and{" "}
                        <code className="font-mono">-1</code>.
                      </span>
                    </div>
                  </InfoBox>
                </div>

                {/* Native vs Custom Elements */}
                <div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">
                    Native vs Custom Elements
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
                    Semantic HTML elements like{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      &lt;button&gt;
                    </code>
                    ,{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      &lt;a href&gt;
                    </code>
                    , and{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      &lt;input&gt;
                    </code>{" "}
                    are keyboard-accessible by default. A button can be activated
                    with Enter or Space. A link can be followed with Enter. Form
                    inputs accept keyboard input naturally. When you use a{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      &lt;div&gt;
                    </code>{" "}
                    or{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      &lt;span&gt;
                    </code>{" "}
                    as an interactive element, you lose all built-in behavior and
                    must manually add{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      tabindex
                    </code>
                    ,{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      role
                    </code>
                    ,{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      onKeyDown
                    </code>
                    , and{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      onClick
                    </code>{" "}
                    handlers. Always prefer native elements when a suitable one
                    exists.
                  </p>
                </div>

                {/* Focus Indicators */}
                <div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">
                    Focus Indicators
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
                    WCAG 2.4.7 requires a visible focus indicator whenever
                    somebody is using the keyboard. The modern approach is to use{" "}
                    <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                      :focus-visible
                    </code>{" "}
                    which shows the focus ring for keyboard navigation but not
                    when a button is clicked with a mouse. (Text fields show it
                    either way, because typing comes next.) Never
                    remove the browser default outline without providing a
                    high-contrast replacement.
                  </p>

                  <CodeBlock
                    code={`:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}`}
                    language="css"
                    title="focus-indicators.css"
                    variant="good"
                  />

                  <CodeBlock
                    code={`*:focus {
  outline: none; /* NEVER do this without a replacement! */
}`}
                    language="css"
                    title="never-do-this.css"
                    variant="bad"
                  />
                </div>
              </div>
            </section>

            {/* ============================================================ */}
            {/* 3. SKIP LINKS                                                  */}
            {/* ============================================================ */}
            <section id="skip-links" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <SkipForward className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Skip Links
                </h2>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  Skip navigation links are anchor links placed at the very
                  beginning of a page. They are visually hidden until they
                  receive keyboard focus, at which point they slide into view.
                  When activated, they move focus directly to the main content
                  area, allowing keyboard users to bypass the header, navigation
                  menus, and other repetitive blocks that appear on every page.
                  Without skip links, a keyboard user visiting your site must
                  press Tab through every single navigation link on every page
                  load before reaching the content.
                </p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  WCAG Success Criterion 2.4.1 (Bypass Blocks) requires a
                  mechanism for skipping repeated content. Skip links are the
                  simplest, most universally supported approach. They are
                  typically implemented as the very first element inside the{" "}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                    &lt;body&gt;
                  </code>{" "}
                  tag, styled off-screen by default, and animated into view on
                  focus.
                </p>
              </div>

              <DemoContainer
                title="Skip Link Demo"
                instructions="Press Tab (Option+Tab in Safari, unless you have changed its settings) to move into this demo. The skip link appears at the top left. Press Enter to jump past the nav links directly to the main content area."
              >
                <div className="relative bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                  {/* Skip link */}
                  <a
                    href="#demo-main-content"
                    className={cn(
                      "absolute left-2 z-50 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium motion-safe:transition-all motion-safe:duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400",
                      skipLinkVisible ? "top-2" : "-top-12"
                    )}
                    onFocus={() => setSkipLinkVisible(true)}
                    onBlur={() => setSkipLinkVisible(false)}
                    onClick={(e) => {
                      e.preventDefault()
                      skipLinkMainRef.current?.focus()
                    }}
                  >
                    Skip to main content
                  </a>

                  {/* Mini header */}
                  <div className="bg-slate-100 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-700 dark:text-slate-300">
                        Logo
                      </span>
                      <nav aria-label="Demo site" className="flex gap-2">
                        {["Home", "About", "Contact", "Blog"].map((label) => (
                          <a
                            key={label}
                            href="#"
                            onClick={(e) => e.preventDefault()}
                            className="text-xs text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 px-2 py-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {label}
                          </a>
                        ))}
                      </nav>
                    </div>
                  </div>

                  {/* Mini main content */}
                  <div
                    ref={skipLinkMainRef}
                    id="demo-main-content"
                    tabIndex={-1}
                    className="p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset rounded-b-lg"
                  >
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2 text-sm">
                      Main Content Area
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Focus landed here after activating the skip link,
                      bypassing all four navigation links above.
                    </p>
                  </div>
                </div>
              </DemoContainer>

              <CodeBlock
                code={`<!-- Place as the FIRST element inside <body> -->
<a href="#main-content" class="skip-link">
  Skip to main content
</a>

<header>
  <nav>
    <a href="/">Home</a>
    <a href="/about">About</a>
    <a href="/contact">Contact</a>
    <a href="/blog">Blog</a>
  </nav>
</header>

<main id="main-content" tabindex="-1">
  <!-- Your page content -->
</main>`}
                language="html"
                title="skip-link.html"
                variant="good"
              />

              <CodeBlock
                code={`.skip-link {
  position: absolute;
  top: 0;
  left: 0;
  transform: translateY(-110%); /* hidden at any text size */
  background: #1d4ed8;
  color: white;
  padding: 8px 16px;
  z-index: 100;
  font-size: 14px;
  font-weight: 500;
  border-radius: 0 0 4px 0;
}

.skip-link:focus {
  transform: none;
}

@media (prefers-reduced-motion: no-preference) {
  .skip-link {
    transition: transform 0.2s ease;
  }
}`}
                language="css"
                title="skip-link.css"
                variant="good"
              />
            </section>

            {/* ============================================================ */}
            {/* 4. FOCUS MANAGEMENT                                            */}
            {/* ============================================================ */}
            <section id="focus-management" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <Focus className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Focus Management
                </h2>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  In static HTML pages, focus management happens naturally: the
                  user tabs through elements in sequence. But modern web
                  applications are dynamic: content loads asynchronously, pages
                  change without full reloads, and elements appear and disappear
                  in response to user actions. In these situations, you must
                  programmatically move focus to keep keyboard users oriented.
                </p>

                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  When to Manage Focus
                </h3>
                <ul className="space-y-2 text-slate-700 dark:text-slate-300 list-disc list-inside">
                  <li>
                    <strong>After SPA page navigation:</strong> Move focus to the
                    new page heading or main content area.
                  </li>
                  <li>
                    <strong>After adding dynamic content:</strong> When a "Load
                    more" button adds items, move focus to the first new item.
                  </li>
                  <li>
                    <strong>After removing content:</strong> Move focus to the
                    next or previous sibling, never leave it on a removed
                    element.
                  </li>
                  <li>
                    <strong>After a failed form submission:</strong> Move focus
                    to the error summary or the first invalid field. A short
                    success message can go in a live region instead, which is
                    announced without moving focus.
                  </li>
                </ul>
              </div>

              <DemoContainer
                title="Focus Management Demo"
                instructions='Press "Load 3 More Items" and notice that focus moves to the first new item once the items arrive. This is focus management in action.'
              >
                <div className="space-y-3">
                  <ul
                    className="space-y-1"
                    role="list"
                    aria-label="Dynamic item list"
                  >
                    {fmItems.map((item, i) => (
                      <li
                        key={item}
                        ref={i === fmFirstNew ? fmNewItemRef : undefined}
                        tabIndex={-1}
                        className="px-3 py-2 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button
                    ref={fmButtonRef}
                    onClick={loadMoreItems}
                    aria-disabled={fmLoading}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {fmLoading ? "Loading..." : "Load 3 More Items"}
                  </Button>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    After loading, focus moves to the first new item via a{" "}
                    <code className="font-mono">useRef</code> +{" "}
                    <code className="font-mono">.focus()</code> pattern. Every
                    item has <code className="font-mono">tabindex=&quot;-1&quot;</code>,
                    so a script can focus it and Tab skips it.
                  </p>
                </div>
              </DemoContainer>

              <CodeBlock
                code={`import { useRef, useEffect, useState } from 'react';

function DynamicList() {
  const [items, setItems] = useState(['Item 1', 'Item 2', 'Item 3']);
  const [firstNew, setFirstNew] = useState<number | null>(null);
  const newItemRef = useRef<HTMLLIElement>(null);

  // Once new items are on the page, focus the first of them.
  // firstNew starts as null, so nothing takes focus when the page loads.
  useEffect(() => {
    if (firstNew !== null) newItemRef.current?.focus();
  }, [firstNew]);

  const loadMore = () => {
    const count = items.length;
    setItems([
      ...items,
      \`Item \${count + 1}\`,
      \`Item \${count + 2}\`,
      \`Item \${count + 3}\`,
    ]);
    setFirstNew(count);
  };

  return (
    <div>
      <ul>
        {items.map((item, i) => (
          <li
            key={item}
            ref={i === firstNew ? newItemRef : undefined}
            tabIndex={-1} // leave it on: removing it would drop focus
          >
            {item}
          </li>
        ))}
      </ul>
      <button type="button" onClick={loadMore}>Load more items</button>
    </div>
  );
}`}
                language="typescript"
                title="FocusManagement.tsx"
                variant="good"
              />
            </section>

            {/* ============================================================ */}
            {/* 5. ROVING TABINDEX                                             */}
            {/* ============================================================ */}
            <section id="roving-tabindex" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <ArrowLeftRight className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Roving Tabindex
                </h2>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  Consider a toolbar with 10 buttons. If every button were in
                  the tab order, a user would need to press Tab 10 times to move
                  past the toolbar. The roving tabindex pattern solves this:
                  only <strong>one</strong> element in the group has{" "}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                    tabindex=&quot;0&quot;
                  </code>
                  , making it the single tab stop. All other elements have{" "}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                    tabindex=&quot;-1&quot;
                  </code>
                  . Arrow keys move focus (and the{" "}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                    tabindex=&quot;0&quot;
                  </code>{" "}
                  designation) between items within the group.
                </p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  This pattern is used in toolbars, tab lists, menu bars,{" "}
                  <Link
                    href="/guides/accessible-tree-view"
                    className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                  >
                    tree views
                  </Link>
                  , and radio groups. The user Tabs into the widget, uses
                  Arrow keys to navigate within it, and Tabs out to the next
                  component. In most of these widgets, Home jumps to the first
                  item and End to the last. This greatly reduces the number of
                  keystrokes required to navigate past composite widgets.
                </p>
              </div>

              <DemoContainer
                title="Roving Tabindex Toolbar"
                instructions="Tab into the toolbar. Use the Left and Right Arrow keys to move between buttons, and Home or End to jump to the first or last. Press Enter or Space to turn a format on or off. Tab again to leave, then Shift+Tab to come back to the button you left."
              >
                <div className="space-y-4">
                  <div
                    role="toolbar"
                    aria-label="Text formatting"
                    className="flex flex-wrap gap-1 bg-white dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700 w-fit"
                  >
                    {rovingItems.map((item, i) => (
                      <button
                        key={item}
                        type="button"
                        ref={(el) => {
                          rovingRefs.current[i] = el
                        }}
                        tabIndex={i === rovingActive ? 0 : -1}
                        onFocus={() => setRovingActive(i)}
                        onKeyDown={(e) => handleRovingKeyDown(e, i)}
                        onClick={() => {
                          setRovingActive(i)
                          toggleRoving(item)
                        }}
                        aria-pressed={rovingPressed.includes(item)}
                        className={cn(
                          "px-3 py-2 rounded-md text-sm font-medium border focus:outline-none focus:ring-2 focus:ring-blue-500",
                          rovingPressed.includes(item)
                            ? "border-blue-700 dark:border-blue-300 bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]"
                            : "border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded font-mono text-xs">
                        Tab
                      </kbd>{" "}
                      enter/exit
                    </span>
                    <span>
                      <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded font-mono text-xs">
                        Arrow keys
                      </kbd>{" "}
                      move between buttons
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tab stop:{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {rovingItems[rovingActive]}
                    </strong>{" "}
                    (tabindex=&quot;0&quot;). All others have tabindex=&quot;-1&quot;.
                    Turned on:{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {rovingPressed.join(", ") || "none"}
                    </strong>
                    . Moving focus does not press anything.
                  </p>
                </div>
              </DemoContainer>

              <CodeBlock
                code={`import { useState, useRef } from 'react';

const items = ['Bold', 'Italic', 'Underline', 'Strikethrough'];

function Toolbar() {
  const [tabStop, setTabStop] = useState(0);            // the button Tab reaches
  const [pressed, setPressed] = useState<string[]>([]); // the formats that are on
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; // browser shortcuts
    const last = items.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const to = moves[e.key];
    if (to === undefined) return;
    e.preventDefault();
    // Focus here, not in an effect: an effect would also run when the page
    // loads and pull focus into the toolbar. onFocus moves the Tab stop.
    buttonRefs.current[to]?.focus();
  };

  const toggle = (item: string) =>
    setPressed(on => on.includes(item) ? on.filter(x => x !== item) : [...on, item]);

  return (
    <div role="toolbar" aria-label="Formatting options">
      {items.map((item, i) => (
        <button
          key={item}
          type="button"
          ref={(el) => { buttonRefs.current[i] = el; }}
          tabIndex={i === tabStop ? 0 : -1}
          onFocus={() => setTabStop(i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          // Safari does not focus a button you click, so set the stop here too
          onClick={() => { setTabStop(i); toggle(item); }}
          aria-pressed={pressed.includes(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}`}
                language="typescript"
                title="RovingTabindex.tsx"
                variant="good"
              />
            </section>

            {/* ============================================================ */}
            {/* 6. KEYBOARD TRAPS                                              */}
            {/* ============================================================ */}
            <section id="keyboard-traps" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <Lock className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Keyboard Traps
                </h2>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  A keyboard trap occurs when a keyboard user navigates into a
                  component and cannot navigate out using the keyboard alone.
                  The Tab key and Shift+Tab either do nothing or cycle within
                  the same component indefinitely. Common causes include custom
                  widgets that intercept Tab key events without allowing escape,
                  embedded third-party iframes (ads, chat widgets, video
                  players), JavaScript event listeners that call{" "}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-sm">
                    e.preventDefault()
                  </code>{" "}
                  on all keydown events, and auto-focus loops where a blur
                  handler immediately refocuses the same element.
                </p>

                <InfoBox variant="warning">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>WCAG 2.1.2 (No Keyboard Trap):</strong> If
                      keyboard focus can be moved to a component using a
                      keyboard interface, then focus must be movable away from
                      that component using only a keyboard. If leaving takes
                      more than unmodified Tab or arrow keys or another standard
                      exit method, the user must be told how.
                    </span>
                  </div>
                </InfoBox>
              </div>

              <DemoContainer
                title="Keyboard Trap Demo"
                instructions='Switch between the "Bad" and "Good" tabs to compare. In the Bad tab, activating the trap puts you in a field where Tab and Shift+Tab do nothing. Press Escape to get out: we added that exit for this demo, and a real trap has none.'
              >
                <Tabs defaultValue="bad" onValueChange={() => setTrapActive(false)}>
                  <TabsList className="mb-4 h-auto flex-wrap">
                    <TabsTrigger value="bad">Bad: Keyboard Trap</TabsTrigger>
                    <TabsTrigger value="good">Good: No Trap</TabsTrigger>
                  </TabsList>

                  <TabsContent value="bad">
                    <div
                      onKeyDown={handleTrapKeyDown}
                      className={cn(
                        "p-4 rounded-lg border-2 transition-colors",
                        trapActive
                          ? "border-red-400 dark:border-red-600 bg-red-50 dark:bg-red-950/30"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      )}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                          Custom Widget (Trap Demo)
                        </h3>
                        {trapActive && (
                          <Badge className="bg-red-600 text-white text-xs hover:bg-red-600">
                            Trapped!
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                        {trapActive
                          ? "You are now trapped! Tab and Shift+Tab do nothing. Press Escape to exit."
                          : 'Press "Activate Trap" to simulate a keyboard trap.'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {!trapActive ? (
                          <Button
                            ref={trapButtonRef}
                            size="sm"
                            variant="destructive"
                            onClick={activateTrap}
                          >
                            Activate Trap
                          </Button>
                        ) : (
                          <>
                            <label htmlFor={trapInputId} className="text-sm font-medium text-slate-900 dark:text-white">
                              Try to Tab out
                            </label>
                            <input
                              ref={trapInputRef}
                              id={trapInputId}
                              type="text"
                              className="w-52 max-w-full px-3 py-1 text-sm border border-red-600 dark:border-red-400 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                            />
                            <Button
                              size="sm"
                              onClick={releaseTrap}
                              className="bg-green-700 hover:bg-green-800 text-white"
                            >
                              Release the Trap
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="good">
                    <div className="p-4 rounded-lg border-2 border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-950/20">
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-3">
                        Custom Widget (No Trap)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                        This widget correctly allows keyboard navigation in and
                        out. Tab moves through elements normally.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={noTrapInputId} className="text-sm font-medium text-slate-900 dark:text-white">
                          Tab through here
                        </label>
                        <input
                          id={noTrapInputId}
                          type="text"
                          className="w-52 max-w-full px-3 py-1 text-sm border border-green-700 dark:border-green-400 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                        <Button size="sm" variant="outline">
                          Action
                        </Button>
                      </div>
                      <p className="text-xs text-green-700 dark:text-green-400 mt-2 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Tab and Shift+Tab work normally, so there is no keyboard trap.
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>
              </DemoContainer>

              <InfoBox variant="info">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>
                    For more examples and how to find traps, see{" "}
                    <Link
                      href="/wcag/2-1-2"
                      className="underline hover:no-underline font-medium"
                    >
                      2.1.2 No Keyboard Trap
                    </Link>
                    .
                  </span>
                </div>
              </InfoBox>

              <CodeBlock
                code={`// BAD: This creates a keyboard trap!
element.addEventListener('keydown', (e) => {
  e.preventDefault(); // Prevents ALL keys including Tab
  // Handle your custom keys here
});

// BAD: Auto-focus loop
input.addEventListener('blur', () => {
  input.focus(); // User can never leave this input
});`}
                language="typescript"
                title="keyboard-trap-causes.ts"
                variant="bad"
              />

              <CodeBlock
                code={`// GOOD: Only prevent default for the keys you handle
element.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    handleArrowNavigation(e.key);
  }
  // Tab, Shift+Tab, Escape pass through naturally
});

// GOOD: Validate on blur without trapping
input.addEventListener('blur', () => {
  validateField(input); // Validate but do NOT refocus
});`}
                language="typescript"
                title="keyboard-trap-prevention.ts"
                variant="good"
              />
            </section>

            {/* ============================================================ */}
            {/* 7. MODAL FOCUS TRAPPING                                        */}
            {/* ============================================================ */}
            <section id="focus-trapping" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <Maximize2 className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Modal Focus Trapping
                </h2>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  A modal dialog is the one place where holding focus is
                  right. When a modal is open, focus{" "}
                  <em>should</em> stay inside it, because the content behind is
                  inert and usually dimmed or covered. Without that, a keyboard
                  user could Tab behind the modal into content they cannot see or
                  use. It is not an exception to 2.1.2: a modal passes because
                  Escape or its own buttons always let people leave.
                </p>

                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Requirements for Accessible Modals
                </h3>
                <ol className="space-y-2 text-slate-700 dark:text-slate-300 list-decimal list-inside">
                  <li>
                    <strong>Focus moves into the modal</strong> when it opens,
                    usually to the first control, or to the heading when there is
                    a lot to read first.
                  </li>
                  <li>
                    <strong>Tab cycles within the modal only.</strong> From the
                    last element, Tab wraps to the first. From the first,
                    Shift+Tab wraps to the last. (A native dialog may also visit
                    the browser&apos;s own toolbar on the way round, which is
                    fine.)
                  </li>
                  <li>
                    <strong>Escape closes the modal.</strong> This is the
                    standard convention users expect.
                  </li>
                  <li>
                    <strong>Focus returns to the trigger</strong> when the modal
                    closes, so the user resumes where they left off.
                  </li>
                  <li>
                    <strong>Background content is inert.</strong> A native{" "}
                    <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                      &lt;dialog&gt;
                    </code>{" "}
                    opened with{" "}
                    <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                      showModal()
                    </code>{" "}
                    does this for you. A hand-built one needs{" "}
                    <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                      role=&quot;dialog&quot;
                    </code>{" "}
                    and{" "}
                    <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                      aria-modal=&quot;true&quot;
                    </code>
                    , plus the{" "}
                    <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                      inert
                    </code>{" "}
                    attribute on everything outside it:{" "}
                    <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                      aria-modal
                    </code>{" "}
                    only tells assistive technology, it does not stop focus or
                    clicks.
                  </li>
                </ol>
              </div>

              <DemoContainer
                title="Modal Focus Trapping Demo"
                instructions="Press 'Open Dialog' to open the modal. Try Tab (cycles within), Shift+Tab (wraps backward), and Escape (closes and returns focus to the button)."
              >
                <div className="relative">
                  <Button
                    ref={modalTriggerRef}
                    onClick={() => modalRef.current?.showModal()}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    size="sm"
                  >
                    Open Dialog
                  </Button>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Focus is trapped inside the dialog. Escape closes it. Focus
                    returns to this button on close.
                  </p>

                  {/* The padding is on the inner box, so a click on the dialog itself is a click on its backdrop. */}
                  <dialog
                    ref={modalRef}
                    aria-labelledby={modalTitleId}
                    onKeyDown={handleModalKeyDown}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) closeModal()
                    }}
                    // The browser returns focus by itself, except after a click in Safari, which never focused the button.
                    onClose={() => modalTriggerRef.current?.focus()}
                    className="m-auto w-[min(28rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-0 text-left text-slate-900 shadow-2xl backdrop:bg-black/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <div className="p-6">
                      <h3 id={modalTitleId} className="text-lg font-semibold text-slate-900 dark:text-white mb-3">
                        Accessible Dialog
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                        Focus is held within this dialog. Tab cycles between
                        the input, Close, and Confirm buttons. Press Escape to
                        close, and focus will return to the trigger button.
                      </p>
                      <div className="space-y-3">
                        <div>
                          <label htmlFor={modalInputId} className="block text-sm font-medium">
                            Type something
                          </label>
                          <input
                            id={modalInputId}
                            type="text"
                            className="mt-1 w-full px-3 py-2 text-sm border border-slate-500 dark:border-slate-500 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button variant="outline" size="sm" onClick={closeModal}>
                            Close
                          </Button>
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={closeModal}
                          >
                            Confirm
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-950/30 rounded text-xs text-blue-700 dark:text-blue-300 flex items-center gap-1">
                        <Info className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
                        Focus cycles: Input, Close, Confirm, then wraps back
                        to Input.
                      </div>
                    </div>
                  </dialog>
                </div>
              </DemoContainer>

              <CodeBlock
                code={`import { useEffect, useId, useRef } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void; // set isOpen to false here
  title: string;
  children: React.ReactNode;
}

const CONTROLS = [
  'button:not([disabled])', '[href]', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // 1 and 5. Moves focus in and makes the rest of the page inert
    if (isOpen && !dialog.open) dialog.showModal();
    // 4. Puts focus back where it was before the dialog opened
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  // 2. Wrap Tab. Optional here: without it, Tab also visits
  //    the browser's toolbar before it comes back round.
  const wrapTab = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const controls = dialogRef.current?.querySelectorAll<HTMLElement>(CONTROLS);
    if (!controls?.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    const at = document.activeElement;

    if (e.shiftKey && (at === first || at === dialogRef.current)) {
      e.preventDefault();
      last.focus(); // Wrap backward
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus(); // Wrap forward
    }
  };

  return (
    // 3. Escape closes a modal <dialog> by itself, and onClose reports it
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onKeyDown={wrapTab}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <button type="button" onClick={onClose}>Close</button>
    </dialog>
  );
}`}
                language="typescript"
                title="AccessibleModal.tsx"
                variant="good"
              />
            </section>

            {/* ============================================================ */}
            {/* 8. CUSTOM WIDGETS                                              */}
            {/* ============================================================ */}
            <section id="custom-widgets" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <Settings className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Custom Widgets
                </h2>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  When building custom interactive widgets (dropdown menus, tabs,
                  tree views, sliders, comboboxes), implement the keyboard
                  patterns that users expect from the WAI-ARIA
                  Authoring Practices Guide. These conventions are what
                  assistive technology users learn and rely on. Deviating from
                  them makes your widget unpredictable, and can make it unusable,
                  for keyboard-only users.
                </p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  The table below summarizes the expected keyboard interactions
                  for common widget types. When building any custom widget,
                  always consult the{" "}
                  <a
                    href="https://www.w3.org/WAI/ARIA/apg/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 underline hover:no-underline"
                  >
                    WAI-ARIA Authoring Practices Guide
                  </a>{" "}
                  for the full pattern. It is guidance rather than a standard,
                  but it is what most people expect.
                </p>
              </div>

              <div tabIndex={0} role="region" aria-label="Custom Widgets" className="overflow-x-auto my-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800">
                      <th
                        scope="col"
                        className="text-left px-4 py-3 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                      >
                        Widget
                      </th>
                      <th
                        scope="col"
                        className="text-left px-4 py-3 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                      >
                        Keys
                      </th>
                      <th
                        scope="col"
                        className="text-left px-4 py-3 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                      >
                        Behavior
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-700 dark:text-slate-300">
                    <tr>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Button
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Enter
                        </kbd>{" "}
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Space
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Activate
                      </td>
                    </tr>
                    <tr className="bg-slate-50 dark:bg-slate-900/50">
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Link
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Enter
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Navigate
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Checkbox
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Space
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Toggle
                      </td>
                    </tr>
                    <tr className="bg-slate-50 dark:bg-slate-900/50">
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Radio Group
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Arrow keys
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Move and select
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Tabs
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Arrow keys
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Move between tabs
                      </td>
                    </tr>
                    <tr className="bg-slate-50 dark:bg-slate-900/50">
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Menu
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Arrow keys
                        </kbd>{" "}
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Enter
                        </kbd>{" "}
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Escape
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Navigate, select, close
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Dialog
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Tab
                        </kbd>{" "}
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Escape
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Cycle focus, close
                      </td>
                    </tr>
                    <tr className="bg-slate-50 dark:bg-slate-900/50">
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Combobox
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Arrow keys
                        </kbd>{" "}
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Enter
                        </kbd>{" "}
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Escape
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Navigate, select, close
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700 font-medium">
                        Slider
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        <kbd className="px-1.5 py-0.5 bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 rounded text-xs font-mono">
                          Arrow keys
                        </kbd>
                      </td>
                      <td className="px-4 py-3 border border-slate-200 dark:border-slate-700">
                        Adjust value
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* ============================================================ */}
            {/* 9. TESTING CHECKLIST                                            */}
            {/* ============================================================ */}
            <section id="testing-checklist" className="scroll-mt-24 mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
                  <CheckSquare className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Testing Checklist
                </h2>
              </div>

              <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
                Use this checklist every time you build or audit a page.
                Disconnect your mouse, put it in a drawer, and navigate the
                entire page using only your keyboard. Mark each item as you
                verify it. You can download a PDF copy of this checklist using
                the button below.
              </p>

              <Card className="border-slate-200 dark:border-slate-700">
                <CardContent className="pt-6">
                  <ol className="space-y-3">
                    {checklistItems.map((item, index) => (
                      <li key={index}>
                        <label className="flex cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checklistState[index] || false}
                            onChange={() => toggleChecklist(index)}
                            className="mt-0.5 h-6 w-6 shrink-0 accent-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:accent-green-400 dark:focus-visible:outline-blue-400"
                          />
                          <span
                            className={cn(
                              "text-sm leading-relaxed",
                              checklistState[index]
                                ? "text-slate-600 dark:text-slate-400 line-through"
                                : "text-slate-700 dark:text-slate-300"
                            )}
                          >
                            <strong className="font-medium">
                              {index + 1}.
                            </strong>{" "}
                            {item}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
                    <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
                      {Object.values(checklistState).filter(Boolean).length} of{" "}
                      {checklistItems.length} items completed
                    </p>
                    <Button
                      onClick={downloadChecklist}
                      variant="outline"
                      size="sm"
                      className="border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                    >
                      <Download className="h-3 w-3 mr-1" />
                      Download PDF Checklist
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
