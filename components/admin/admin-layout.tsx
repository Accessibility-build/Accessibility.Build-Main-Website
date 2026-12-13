"use client"

import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { createContext, useContext, useEffect, useId, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useUser } from "@clerk/nextjs"
import {
  Activity,
  ArrowUpRight,
  Award,
  Bot,
  CircleDollarSign,
  Coins,
  Gauge,
  GraduationCap,
  History,
  House,
  MailPlus,
  Menu,
  MessagesSquare,
  ReceiptText,
  SearchCheck,
  ShieldCheck,
  Target,
  TriangleAlert,
  UsersRound,
  Wrench,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Toaster } from "@/components/ui/sonner"
import { ThemeToggle } from "@/components/theme-toggle"
import { Logo } from "@/components/logo"
// Type only, erased at build time: the module itself is server-only.
import type { AdminNavCounts } from "@/lib/admin/dashboard"
import { isFocusedWorkspacePath } from "@/lib/site-layout"
import { cn } from "@/lib/utils"

type AdminLayoutProps = {
  children: ReactNode
}

type AdminShellProps = {
  children: ReactNode
  /** Sidebar badge counts, loaded on the server by app/admin/layout.tsx. */
  counts?: AdminNavCounts | null
}

type AdminNavItem = {
  name: string
  /** Shown in the top bar beside the page name, not in the sidebar. */
  description: string
  href: string
  icon: LucideIcon
  badge?: "inbound" | "orders"
}

type AdminNavGroup = {
  /** Null for the dashboard link, which stands alone at the top. */
  label: string | null
  items: AdminNavItem[]
}

// Ordered by the owner's day: find and answer clients, then money, then the people who bought,
// then whether the product works, then outbound email, then housekeeping.
const adminNavGroups: AdminNavGroup[] = [
  {
    label: null,
    items: [
      { name: "Dashboard", description: "What needs you today", href: "/admin", icon: Gauge },
    ],
  },
  {
    label: "Sell",
    items: [
      { name: "Prospects", description: "Inbound leads and outreach", href: "/admin/prospects", icon: Target, badge: "inbound" },
      { name: "Invoices", description: "Client invoices and payments", href: "/admin/invoices", icon: ReceiptText },
    ],
  },
  {
    label: "Money",
    items: [
      { name: "Billing", description: "Orders and payments", href: "/admin/billing", icon: CircleDollarSign, badge: "orders" },
      { name: "Credits", description: "Balances and grants", href: "/admin/credits", icon: Coins },
    ],
  },
  {
    label: "Customers",
    items: [
      { name: "Users", description: "Accounts and access", href: "/admin/users", icon: UsersRound },
      { name: "Courses", description: "Course licences and seats", href: "/admin/courses", icon: GraduationCap },
      { name: "Certificates", description: "Certificates and final exams", href: "/admin/certificates", icon: Award },
    ],
  },
  {
    label: "Product",
    items: [
      { name: "Tools", description: "Usage and reliability", href: "/admin/tools", icon: Wrench },
      { name: "Assistant", description: "Questions, leads and cost", href: "/admin/assistant", icon: Bot },
      { name: "Comments", description: "Case study discussion", href: "/admin/comments", icon: MessagesSquare },
    ],
  },
  {
    label: "Send",
    items: [
      { name: "Marketing", description: "Newsletter and campaigns", href: "/admin/marketing", icon: MailPlus },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Audit log", description: "Administrative actions", href: "/admin/audit-log", icon: History },
      { name: "Diagnostics", description: "Runtime error snapshot", href: "/admin/error-report", icon: TriangleAlert },
      { name: "SEO review", description: "Content and crawl checks", href: "/admin/seo-dashboard", icon: SearchCheck },
    ],
  },
]

const allAdminNavItems = adminNavGroups.flatMap((group) => group.items)

function isActiveRoute(pathname: string, href: string) {
  return pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))
}

/** The number on a link and the words a screen reader hears after the link's name. */
function badgeFor(item: AdminNavItem, counts: AdminNavCounts | null | undefined): { count: number; label: string } | null {
  if (!counts || !item.badge) return null
  if (item.badge === "inbound") {
    const waiting = counts.inboundWaiting
    if (!waiting) return null
    return { count: waiting, label: `${waiting} inbound ${waiting === 1 ? "lead" : "leads"} waiting` }
  }
  const orders = counts.ordersNeedingDecision
  if (!orders) return null
  return { count: orders, label: orders === 1 ? "1 order needs a decision" : `${orders} orders need a decision` }
}

/** True for everything rendered inside the shell, so a page's own <AdminLayout> adds nothing. */
const AdminShellContext = createContext(false)

type AdminNavigationProps = {
  pathname: string
  counts?: AdminNavCounts | null
  onNavigate?: () => void
}

function AdminNavigation({ pathname, counts, onNavigate }: AdminNavigationProps) {
  // The navigation is rendered twice (fixed sidebar and drawer), so group label ids are per instance.
  const idPrefix = useId()

  return (
    <nav className="space-y-5" aria-label="Admin">
      {adminNavGroups.map((group, groupIndex) => {
        const labelId = group.label ? `${idPrefix}-group-${groupIndex}` : undefined

        return (
          <div key={group.label ?? "dashboard"}>
            {group.label ? (
              <p id={labelId} className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{group.label}</p>
            ) : null}
            <ul aria-labelledby={labelId} className={cn("space-y-0.5", group.label && "mt-1.5")}>
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isActiveRoute(pathname, item.href)
                const badge = badgeFor(item, counts)

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-teal-300 dark:focus-visible:ring-offset-slate-950",
                        active
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                          : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white",
                      )}
                      onClick={onNavigate}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {/* The link's name reads "Prospects, 2 inbound leads waiting"; the pill is the same number for the eye. */}
                      <span className="min-w-0 flex-1 truncate">
                        {item.name}
                        {badge ? <span className="sr-only">, {badge.label}</span> : null}
                      </span>
                      {badge ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "inline-flex min-w-6 shrink-0 justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                            active
                              ? "bg-white text-slate-950 dark:bg-slate-950 dark:text-white"
                              : "bg-teal-700 text-white dark:bg-teal-300 dark:text-slate-950",
                          )}
                        >
                          {badge.count > 99 ? "99+" : badge.count}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

function AdminSidebarContent({ pathname, counts, onNavigate, inDrawer = false }: AdminNavigationProps & { inDrawer?: boolean }) {
  const { user } = useUser()
  const email = user?.primaryEmailAddress?.emailAddress

  return (
    <div className="flex h-full min-h-0 flex-col bg-white dark:bg-slate-950">
      {/* In the drawer the right-hand side is left free for the drawer's close button. */}
      <div className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800", inDrawer && "pr-12")}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-950 text-white dark:bg-white dark:text-slate-950">
          <Logo className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-950 dark:text-white">Accessibility.build</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">Administration</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <AdminNavigation pathname={pathname} counts={counts} onNavigate={onNavigate} />
      </div>

      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        {email ? (
          <p className="mb-2 truncate px-3 text-xs text-slate-600 dark:text-slate-400" title={email}>Signed in as {email}</p>
        ) : null}
        <Link
          href="/"
          className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white dark:focus-visible:ring-teal-300 dark:focus-visible:ring-offset-slate-950"
          onClick={onNavigate}
        >
          <House className="h-4 w-4" aria-hidden="true" />
          Return to website
          <ArrowUpRight className="ml-auto h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

/**
 * Toasts on admin screens come from the site-wide <Toaster /> in the root layout, which sits
 * behind SiteOnly. If /admin is ever added to the focused workspaces in lib/site-layout.ts (to take
 * the consent banner and the assistant off these screens), that toaster unmounts here and this one
 * takes over. The two conditions are opposites, so there is never a second toaster.
 */
function AdminToaster() {
  return isFocusedWorkspacePath(usePathname()) ? <Toaster /> : null
}

/**
 * The admin frame: sidebar, top bar and the main landmark. app/admin/layout.tsx renders it once
 * around every admin route, so it stays on screen while a page loads.
 *
 * - The fixed sidebar shows from 1024px. Below that it is a drawer behind the menu button: at
 *   768px a fixed sidebar left under 500px for tables that need 680px.
 * - There is no skip link here. The root layout's "Skip to main content" is the first focusable
 *   element on every page and targets #main-content, which is this shell's <main>.
 * - "ph-no-capture" is PostHog's own opt-out class: clicks inside the shell are not autocaptured,
 *   so prospect names and email addresses on these screens stay out of analytics.
 */
export function AdminShell({ children, counts = null }: AdminShellProps) {
  const pathname = usePathname() ?? "/admin"
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const currentItem = allAdminNavItems.find((item) => isActiveRoute(pathname, item.href)) ?? allAdminNavItems[0]

  // The drawer only exists below 1024px. If the window grows past that while it is open, close it,
  // or its overlay would sit over a page that already shows the fixed sidebar.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)")
    const closeWhenWide = () => {
      if (wide.matches) setMobileNavOpen(false)
    }
    wide.addEventListener("change", closeWhenWide)
    return () => wide.removeEventListener("change", closeWhenWide)
  }, [])

  return (
    <AdminShellContext.Provider value={true}>
      <div data-admin-shell="" className="ph-no-capture min-h-screen bg-slate-100/70 text-slate-950 dark:bg-slate-950 dark:text-white">
        <aside aria-label="Admin sidebar" className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 lg:block dark:border-slate-800">
          <AdminSidebarContent pathname={pathname} counts={counts} />
        </aside>

        <div className="min-w-0 lg:pl-64">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" className="h-10 w-10 shrink-0 lg:hidden" aria-label="Open admin navigation">
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" aria-describedby={undefined} className="ph-no-capture w-[min(18rem,88vw)] p-0 sm:max-w-xs">
                  <SheetHeader className="sr-only">
                    <SheetTitle>Admin navigation</SheetTitle>
                  </SheetHeader>
                  <AdminSidebarContent pathname={pathname} counts={counts} onNavigate={() => setMobileNavOpen(false)} inDrawer />
                </SheetContent>
              </Sheet>

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-slate-600 dark:text-slate-400">Admin / {currentItem.name}</p>
                <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">{currentItem.description}</p>
              </div>

              <div className="hidden items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 sm:flex dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Restricted
              </div>
              <Button asChild variant="ghost" size="icon" className="h-10 w-10 shrink-0" title="Open service status">
                <Link href="/status" aria-label="Open service status">
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </Link>
              </Button>
              <ThemeToggle />
            </div>
          </header>

          <main id="main-content" className="min-w-0 p-4 outline-none sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-[1600px]">{children}</div>
          </main>
        </div>

        <AdminToaster />
      </div>
    </AdminShellContext.Provider>
  )
}

/**
 * Every admin page wraps its content in <AdminLayout>. Inside app/admin/layout.tsx the shell is
 * already on screen, so this passes its children straight through. Rendered anywhere else it still
 * draws the whole shell (without badge counts), which is what it did before the layout existed.
 */
export function AdminLayout({ children }: AdminLayoutProps) {
  const insideShell = useContext(AdminShellContext)
  if (insideShell) return <>{children}</>
  return <AdminShell>{children}</AdminShell>
}
