"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import {
  ChevronDown,
  Menu,
  Search,
  X,
  CreditCard,
  Settings,
  LogOut,
  Coins,
  Zap,
  RefreshCw,
  UserRound,
  ScanSearch,
  Image as ImageIcon,
  Contrast,
  Heading,
  Palette,
  Layers,
  ListChecks,
  BookOpenCheck,
  BookOpenText,
  ChefHat,
  BookOpen,
  ChartNoAxesCombined,
  Scale,
  Landmark,
  Telescope,
  Library,
  LayoutGrid,
  ChartColumn,
  GraduationCap,
  Newspaper,
  Package,
  Laptop,
  House,
  type LucideIcon,
  Info,
  Microscope,
  FileText,
  ShieldCheck,
  CircleHelp,
  Gavel,
  Globe,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useClerk, useUser } from "@clerk/nextjs";
import { useCredits } from "@/hooks/use-credits";
import { SEARCH_OPEN_EVENT, type SearchOpenDetail } from "@/lib/search/open";

// Loaded the first time search is opened, so the dialog, cmdk and the ranking code stay out of
// the bundle every page ships.
const SearchDialog = dynamic(
  () => import("@/components/search/search-dialog").then((module) => module.SearchDialog),
  { ssr: false }
);

type NavChild = {
  name: string;
  href: string;
  description?: string;
  icon: LucideIcon;
};

type NavItem = {
  name: string;
  /** The section's own page. Products has none: it lists separate things, not one section. */
  href?: string;
  menuLabel?: string;
  menuIcon?: LucideIcon;
  viewAllLabel?: string;
  viewAllIcon?: LucideIcon;
  children?: NavChild[];
};

function MenuIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return <Icon className={className} aria-hidden="true" />;
}

// Six top-level items. The full nav shows from 1280px (xl); narrower windows, tablets included,
// use the compact bar and the menu sheet.
//   Tools: the URL auditor, the Law Finder, the five other tools people use most, then the full list.
//   Learn: the checklist, guides, criteria, recipes and glossary.
//   Research: studies, law and the blog.
//   Products: things to buy or install. No page of its own.
// /hell is deliberately absent: it is a noindexed demonstration, not a destination.
const navItems: NavItem[] = [
  {
    name: "Tools",
    href: "/tools",
    menuLabel: "Accessibility tools",
    menuIcon: Zap,
    viewAllLabel: "All tools",
    viewAllIcon: LayoutGrid,
    children: [
      {
        name: "URL Accessibility Auditor",
        href: "/tools/url-accessibility-auditor",
        description: "More than axe: keyboard, reflow and spacing",
        icon: ScanSearch,
      },
      {
        name: "Accessibility Law Finder",
        href: "/tools/accessibility-law-finder",
        description: "See which accessibility laws apply to you",
        icon: Globe,
      },
      {
        name: "Color Palette Generator",
        href: "/tools/color-palette-generator",
        description: "Build accessible color schemes from one color",
        icon: Palette,
      },
      {
        name: "Color Contrast Checker",
        href: "/tools/contrast-checker",
        description: "WCAG contrast ratios with APCA context",
        icon: Contrast,
      },
      {
        name: "Alt Text Checker",
        href: "/tools/alt-text-checker",
        description: "Check the alt text of every image on a page",
        icon: ImageIcon,
      },
      {
        name: "Heading Structure Analyzer",
        href: "/tools/heading-analyzer",
        description: "Find skipped and missing heading levels",
        icon: Heading,
      },
      {
        name: "Text Over Image Contrast Checker",
        href: "/tools/text-over-image-contrast-checker",
        description: "Measure text contrast against a photo or hero",
        icon: Layers,
      },
    ],
  },
  {
    name: "Learn",
    href: "/learn",
    menuLabel: "Learning resources",
    menuIcon: GraduationCap,
    viewAllLabel: "Component patterns and learning hub",
    viewAllIcon: Library,
    children: [
      {
        name: "WCAG 2.2 Checklist",
        href: "/checklists/wcag-2-2",
        description: "Interactive checklist with PDF and Excel export",
        icon: ListChecks,
      },
      {
        name: "Implementation Guides",
        href: "/guides",
        description: "Practical how-to guides and references",
        icon: BookOpenText,
      },
      {
        name: "WCAG Success Criteria",
        href: "/wcag",
        description: "A guide to each WCAG 2.2 criterion",
        icon: BookOpenCheck,
      },
      {
        name: "Accessibility Recipes",
        href: "/recipes",
        description: "Small techniques with live demos",
        icon: ChefHat,
      },
      {
        name: "Glossary",
        href: "/glossary",
        description: "Accessibility terms explained",
        icon: BookOpen,
      },
    ],
  },
  {
    name: "Research",
    href: "/research",
    menuLabel: "Research and compliance",
    menuIcon: ChartNoAxesCombined,
    viewAllLabel: "All research",
    viewAllIcon: ChartColumn,
    children: [
      {
        name: "State of Accessibility",
        href: "/research/state-of-accessibility",
        description: "Annual web accessibility report",
        icon: ChartNoAxesCombined,
      },
      {
        name: "Lawsuit Tracker",
        href: "/research/accessibility-lawsuits",
        description: "ADA accessibility litigation data",
        icon: Scale,
      },
      {
        name: "Court cases",
        href: "/cases",
        description: "What the landmark accessibility cases decided",
        icon: Gavel,
      },
      {
        name: "Compliance & Laws",
        href: "/compliance",
        description: "ADA, EAA, Section 508, and state laws",
        icon: Landmark,
      },
      {
        name: "WCAG 3.0 Guide",
        href: "/wcag-3",
        description: "Next-gen accessibility standards",
        icon: Telescope,
      },
      {
        name: "Blog",
        href: "/blog",
        description: "Analysis, standards news and how-to articles",
        icon: Newspaper,
      },
    ],
  },
  { name: "Services", href: "/services" },
  {
    name: "Products",
    menuLabel: "Products",
    menuIcon: Package,
    children: [
      {
        name: "Courses",
        href: "/courses",
        description: "Certification preparation and accessible design",
        icon: GraduationCap,
      },
      {
        name: "Tool credits",
        href: "/pricing",
        description: "One-time credit packs, no subscription",
        icon: Coins,
      },
      {
        name: "Mac app",
        href: "/desktop",
        description: "Free WCAG contrast picker for macOS",
        icon: Laptop,
      },
    ],
  },
  {
    name: "About",
    href: "/about",
    menuLabel: "About the practice",
    menuIcon: Info,
    viewAllLabel: "About Accessibility.build",
    viewAllIcon: Info,
    children: [
      {
        name: "Founder profile",
        href: "/authors/khushwant-parihar",
        description: "Khushwant Parihar, CPACC, DHS Trusted Tester",
        icon: UserRound,
      },
      {
        name: "Audit methodology",
        href: "/methodology",
        description: "How audits are scoped, tested, and reported",
        icon: Microscope,
      },
      {
        name: "Sample audit report",
        href: "/sample-audit-report",
        description: "The structure every audit follows",
        icon: FileText,
      },
      {
        name: "Trust Centre",
        href: "/trust",
        description: "Ownership, legal entity, security, and policies",
        icon: ShieldCheck,
      },
      {
        name: "Procurement",
        href: "/procurement",
        description: "Documents buyers ask for before engaging",
        icon: Landmark,
      },
      {
        name: "FAQ",
        href: "/faq",
        description: "Services, pricing, tools, and accounts",
        icon: CircleHelp,
      },
    ],
  },
];

/** True on the page itself and on anything beneath it: "/wcag" covers "/wcag/1-4-3" but not "/wcag-3". */
function isWithin(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isSectionActive(item: NavItem, pathname: string): boolean {
  if (item.href && isWithin(pathname, item.href)) return true;
  return (item.children ?? []).some((child) => isWithin(pathname, child.href));
}

const NAV_ACTIVE_CLASS = "bg-primary/10 font-semibold text-blue-700 dark:text-primary";
const NAV_IDLE_CLASS = "text-foreground/80 hover:bg-primary/5 hover:text-primary";

/**
 * One section of the site menu sheet: a disclosure button and the links it reveals. The links
 * stay out of the tab order until the section is opened, which takes the menu from 43 tab stops
 * to about a dozen.
 */
function MenuSection({
  item,
  pathname,
  open,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const panelId = useId();
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={cn(
          "flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-base font-semibold transition-colors hover:bg-primary/5",
          isSectionActive(item, pathname) ? "text-blue-700 dark:text-primary" : "text-foreground"
        )}
      >
        {item.name}
        <ChevronDown
          className={cn("h-5 w-5 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {/* The hidden attribute, not a display class: preflight gives it display none, and the list
          has no display utility of its own to override that. */}
      <ul id={panelId} hidden={!open} className="mb-2 ml-3 mt-1 space-y-0.5 border-l-2 border-primary/20 pl-2">
        {(item.children ?? []).map((child) => (
          <li key={child.href}>
            <Link
              href={child.href}
              prefetch={false}
              aria-current={pathname === child.href ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "grid grid-cols-[28px_minmax(0,1fr)] items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-primary/5",
                pathname === child.href ? "text-blue-700 dark:text-primary" : "text-foreground"
              )}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                <MenuIcon icon={child.icon} className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-medium">{child.name}</span>
                {child.description && (
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{child.description}</span>
                )}
              </span>
            </Link>
          </li>
        ))}
        {item.href && (
          <li>
            <Link
              href={item.href}
              prefetch={false}
              aria-current={pathname === item.href ? "page" : undefined}
              onClick={onNavigate}
              className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm font-medium text-blue-700 transition-colors hover:bg-primary/5 dark:text-primary"
            >
              <MenuIcon icon={item.viewAllIcon ?? LayoutGrid} className="h-4 w-4" />
              {item.viewAllLabel ?? `All ${item.name.toLowerCase()}`}
            </Link>
          </li>
        )}
      </ul>
    </li>
  );
}

export function Header() {
  const { isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const { credits, isLoading: creditsLoading, error: creditsError, refreshCredits } = useCredits();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  // The search dialog's code is fetched when this turns true, on the first open.
  const [searchRequested, setSearchRequested] = useState(false);
  // True when the bar is too narrow for the desktop nav at a desktop width (large text, text
  // spacing overrides, a long credit balance). The menu button takes over.
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [creditStatus, setCreditStatus] = useState("");
  const pathname = usePathname();

  const rowRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const navListRef = useRef<HTMLUListElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  /** Where focus goes when search closes: the control that opened it. */
  const searchReturnRef = useRef<HTMLElement | null>(null);
  /** Set when search is asked for from inside the menu sheet, which has to close first. */
  const searchAfterMenuRef = useRef(false);
  const creditRefreshRequestedRef = useRef(false);

  const creditCount = credits?.currentCredits || 0;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close the menu when the route changes
  useEffect(() => {
    const closeTimer = window.setTimeout(() => setIsMobileMenuOpen(false), 0);
    return () => window.clearTimeout(closeTimer);
  }, [pathname]);

  // While the menu sheet is open, mark <html> so app/globals.css can take away the floating
  // assistant button, which sat on top of the menu's theme control.
  useEffect(() => {
    const root = document.documentElement;
    if (isMobileMenuOpen) root.setAttribute("data-mobile-menu-open", "");
    else root.removeAttribute("data-mobile-menu-open");
    return () => root.removeAttribute("data-mobile-menu-open");
  }, [isMobileMenuOpen]);

  // Fit check. CSS alone already keeps the bar from overlapping: nothing in it shrinks below its
  // content and the row wraps. Wrapping makes a sticky header twice as tall, though, so when the
  // nav would not fit on one line it is swapped for the menu button instead. The nav stays in
  // the page, invisible and out of the flow, so its natural width can still be measured and the
  // swap undone when there is room again. Counting the menu button's own width while collapsed
  // gives the two states different thresholds, so they cannot flip back and forth.
  useEffect(() => {
    const row = rowRef.current;
    const brand = brandRef.current;
    const list = navListRef.current;
    const actions = actionsRef.current;
    if (!row || !brand || !list || !actions || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const listWidth = list.getBoundingClientRect().width;
      // Zero below the xl breakpoint, where CSS hides the nav and already shows the menu button.
      if (listWidth === 0) {
        setNavCollapsed(false);
        return;
      }
      const style = window.getComputedStyle(row);
      const available = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const gap = parseFloat(style.columnGap) || 0;
      const needed =
        brand.getBoundingClientRect().width + listWidth + actions.getBoundingClientRect().width + gap * 2;
      setNavCollapsed(needed > available + 0.5);
    };

    const observer = new ResizeObserver(measure);
    for (const element of [row, brand, list, actions]) observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The sheet is the phone and tablet menu. If the window grows and the desktop nav is back,
  // close it rather than leave a modal open over a page that no longer needs it.
  useEffect(() => {
    if (!isMobileMenuOpen || navCollapsed) return;
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeIfDesktop = () => {
      if (desktop.matches) setIsMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeIfDesktop);
    return () => desktop.removeEventListener("change", closeIfDesktop);
  }, [isMobileMenuOpen, navCollapsed]);

  const openSearch = useCallback((trigger?: HTMLElement | null) => {
    searchReturnRef.current = trigger ?? searchButtonRef.current;
    setSearchRequested(true);
    setIsSearchOpen(true);
  }, []);

  // Search can be opened with Cmd+K or Ctrl+K, and by any control that calls openSiteSearch
  // (lib/search/open.ts), such as the button on the 404 page.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (isSearchOpen) return;
      if (isMobileMenuOpen) {
        // One modal at a time: the sheet closes, then its close handler opens search.
        searchAfterMenuRef.current = true;
        setIsMobileMenuOpen(false);
        return;
      }
      const active = document.activeElement;
      openSearch(active instanceof HTMLElement && active !== document.body ? active : null);
    };
    const handleOpenRequest = (event: Event) => {
      // Tells the caller the header has taken the request.
      event.preventDefault();
      openSearch((event as CustomEvent<SearchOpenDetail>).detail?.trigger);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(SEARCH_OPEN_EVENT, handleOpenRequest);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(SEARCH_OPEN_EVENT, handleOpenRequest);
    };
  }, [isMobileMenuOpen, isSearchOpen, openSearch]);

  // Refresh credits when user signs in or navigates
  useEffect(() => {
    if (isSignedIn) {
      refreshCredits();
    }
  }, [isSignedIn, pathname, refreshCredits]);

  // Say when a refresh the visitor asked for has finished (WCAG 4.1.3): the number changing on
  // screen is silent to a screen reader.
  useEffect(() => {
    if (!creditRefreshRequestedRef.current || creditsLoading) return;
    creditRefreshRequestedRef.current = false;
    const timer = window.setTimeout(
      () =>
        setCreditStatus(
          creditsError
            ? "The credit balance could not be refreshed."
            : `Credit balance updated: ${creditCount} ${creditCount === 1 ? "credit" : "credits"}.`
        ),
      0
    );
    return () => window.clearTimeout(timer);
  }, [creditsLoading, creditsError, creditCount]);

  const handleRefreshCredits = () => {
    creditRefreshRequestedRef.current = true;
    setCreditStatus("");
    refreshCredits();
  };

  const handleSignOut = () => {
    void signOut({ redirectUrl: "/sign-in" });
  };

  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
      {/* Solid backing behind the floating pill once the page scrolls, so text scrolling underneath
          never shows above or around it. It is fixed, so it takes no space and causes no layout
          shift. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-[39] h-[88px] border-b border-border/60 bg-background transition-opacity duration-300 motion-reduce:transition-none",
          isScrolled ? "opacity-100" : "opacity-0"
        )}
      />
      <header
        className={cn(
          "sticky top-4 z-40 mx-auto w-full max-w-7xl px-4 transition-all duration-300 sm:px-6 lg:px-8 2xl:max-w-[90rem]",
          isScrolled ? "top-2" : "top-4"
        )}
      >
        <div
          className={cn(
            // Padding stays constant: the header is sticky, so it occupies
            // normal-flow space. Shrinking it on scroll moved every element
            // below it and counted against CLS (scroll does not exempt a
            // layout shift). Only background and shadow change on scroll.
            // rounded-[2rem] is the same pill as rounded-full at one row (the
            // bar is 66px tall) and stays a sensible shape if the row wraps.
            "rounded-[2rem] border border-border/40 py-3 backdrop-blur-md transition-all duration-300",
            isScrolled
              ? "bg-background/80 shadow-lg"
              : "bg-background/60"
          )}
        >
          {/* No fixed height and nothing clipped. Brand and actions never shrink (shrink-0) and
              the nav's width is its content (w-max list, flex-basis auto), so when the three do
              not fit the row wraps instead of one sliding under another. min-w-0 is left off on
              purpose: it is for boxes whose content can shrink or truncate, and none here can. */}
          <div
            ref={rowRef}
            className="relative flex flex-wrap items-center gap-x-2 gap-y-2 px-4 xl:gap-x-3 xl:px-6"
          >
            <div ref={brandRef} className="flex shrink-0 items-center">
              <Link
                href="/"
                aria-label="Accessibility.build home"
                className="flex items-center space-x-2 transition-transform hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100"
              >
                <Logo className="h-8 w-auto" />
                {/* The name never breaks across lines: one fixed size per breakpoint and nowrap. */}
                <span className="hidden whitespace-nowrap text-base font-bold sm:inline-block xl:text-lg">
                  Accessibility.build
                </span>
              </Link>
            </div>

            <nav
              aria-label="Main"
              className={cn(
                "hidden xl:block xl:flex-[1_0_auto]",
                // visibility: hidden also takes the buttons out of the tab order and the
                // accessibility tree, so the hidden copy is only there to be measured. It is
                // clipped to the bar's width so it can never widen the page; the list inside
                // keeps its natural width, which is what gets measured.
                navCollapsed &&
                  "xl:pointer-events-none xl:invisible xl:absolute xl:left-0 xl:top-0 xl:max-w-full xl:overflow-hidden"
              )}
            >
              <ul ref={navListRef} className="flex w-max items-center gap-0.5 xl:gap-1">
                {navItems.map((item) => {
                  const active = isSectionActive(item, pathname);
                  if (!item.children) {
                    return (
                      <li key={item.name}>
                        <Link
                          href={item.href ?? "/"}
                          aria-current={pathname === item.href ? "page" : active ? "true" : undefined}
                          className={cn(
                            "inline-flex h-10 items-center whitespace-nowrap rounded-full px-1.5 text-sm font-medium transition-colors xl:px-3",
                            active ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS
                          )}
                        >
                          {item.name}
                        </Link>
                      </li>
                    );
                  }
                  return (
                    <li key={item.name}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            aria-current={active ? "true" : undefined}
                            className={cn(
                              "h-10 gap-1 rounded-full px-1.5 text-sm font-medium transition-colors xl:px-3",
                              active ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS
                            )}
                          >
                            {item.name}
                            {/* Shown from xl. Between 1024 and 1279px there is no room for five
                                of them; the button still says it opens a menu (aria-haspopup). */}
                            <ChevronDown className="hidden h-3.5 w-3.5 xl:block" aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="start"
                          className="max-h-[calc(100vh-6rem)] w-[360px] overflow-y-auto rounded-xl border border-border bg-background p-3 shadow-xl"
                        >
                          <DropdownMenuLabel className="flex items-center gap-2 px-3 py-2 text-left">
                            <MenuIcon icon={item.menuIcon ?? Zap} className="h-4 w-4 text-primary" />
                            {item.menuLabel ?? item.name}
                          </DropdownMenuLabel>

                          {item.children.map((child) => (
                            <DropdownMenuItem key={child.href} asChild>
                              <Link
                                href={child.href}
                                // Menus hold up to seven links each; prefetching them all whenever
                                // a menu opens is wasted requests.
                                prefetch={false}
                                aria-current={pathname === child.href ? "page" : undefined}
                                className={cn(
                                  "grid min-h-[64px] w-full grid-cols-[36px_minmax(0,1fr)] items-start gap-3 rounded-lg px-3 py-3 text-left text-sm",
                                  pathname === child.href
                                    ? "bg-primary/10 text-blue-700 dark:text-primary font-semibold"
                                    : "hover:bg-primary/5"
                                )}
                              >
                                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                                  <MenuIcon icon={child.icon} className="h-4 w-4" />
                                </span>
                                <span className="block min-w-0 text-left">
                                  <span className="block font-medium">{child.name}</span>
                                  {child.description && (
                                    <span className="mt-1 block w-full text-left text-xs leading-5 text-muted-foreground">
                                      {child.description}
                                    </span>
                                  )}
                                </span>
                              </Link>
                            </DropdownMenuItem>
                          ))}

                          {item.href && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem asChild>
                                <Link
                                  href={item.href}
                                  prefetch={false}
                                  aria-current={pathname === item.href ? "page" : undefined}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-blue-700 hover:bg-primary/5 dark:text-primary"
                                >
                                  <MenuIcon icon={item.viewAllIcon ?? LayoutGrid} className="h-4 w-4" />
                                  {item.viewAllLabel ?? `All ${item.name.toLowerCase()}`}
                                </Link>
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* ml-auto keeps the actions on the right edge, alone on a second row too. */}
            <div ref={actionsRef} className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 xl:gap-2">
              <Button
                ref={searchButtonRef}
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label="Search"
                aria-haspopup="dialog"
                aria-keyshortcuts="Meta+K Control+K"
                onClick={() => openSearch(searchButtonRef.current)}
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </Button>

              <ThemeToggle />

              {/* Contact: outside the auth check, since an enquiry matters
                  whether or not someone has an account. Outline, so it reads
                  as an action without competing with the filled one.
                  size="sm" matches the other buttons, so the header keeps its
                  constant 66px height and does not reintroduce layout shift.
                  From md up; below that it is in the menu. */}
              <Button
                variant="outline"
                size="sm"
                asChild
                className="hidden rounded-full md:inline-flex"
              >
                <Link href="/contact">Contact</Link>
              </Button>

              {/* Authentication */}
              {isSignedIn ? (
                <div className="flex items-center gap-1 sm:gap-1.5 xl:gap-2">
                  {/* Credit balance: one link, not a button inside a link. */}
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="hidden gap-1 rounded-full border-blue-700 bg-blue-50 hover:bg-blue-100 hover:text-inherit dark:border-blue-400 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 sm:inline-flex"
                  >
                    <Link href="/dashboard" prefetch={false}>
                      <span className="rounded-full bg-blue-600 p-1">
                        <Coins className="!size-3 text-white" aria-hidden="true" />
                      </span>
                      <span className="font-semibold text-blue-700 dark:text-blue-300">
                        {creditCount}
                      </span>
                      {/* A real space, so the link's name is "120 credits", not "120credits".
                          Whitespace between flex items takes no room on screen. */}{" "}
                      <span className="text-xs text-blue-700 dark:text-blue-300">
                        credits
                      </span>
                    </Link>
                  </Button>

                  {/* User Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-full"
                        aria-label="Account menu"
                      >
                        {user?.imageUrl ? (
                          <Image
                            src={user.imageUrl}
                            alt=""
                            width={32}
                            height={32}
                            className="h-8 w-8 rounded-full"
                          />
                        ) : (
                          <UserRound className="h-5 w-5" aria-hidden="true" />
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 rounded-xl p-2 shadow-xl">
                      {/* Who is signed in and their balance: text, not controls. Everything that
                          can be operated below is a menu item, so the arrow keys reach it. */}
                      <DropdownMenuLabel className="px-2 py-2 font-normal">
                        <span className="flex items-center gap-3">
                          {user?.imageUrl ? (
                            <Image
                              src={user.imageUrl}
                              alt=""
                              width={40}
                              height={40}
                              className="h-10 w-10 rounded-full"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                              <UserRound className="h-5 w-5" aria-hidden="true" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {user?.firstName} {user?.lastName}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {user?.emailAddresses[0]?.emailAddress}
                            </span>
                          </span>
                        </span>
                        <span className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2 dark:bg-blue-900/30">
                          <span className="flex items-center gap-2 text-sm font-medium text-blue-800 dark:text-blue-200">
                            <Coins className="h-4 w-4" aria-hidden="true" />
                            Credits
                          </span>
                          <Badge className="bg-blue-700 text-white hover:bg-blue-700">{creditCount}</Badge>
                        </span>
                        <span className="mt-1 block px-1 text-xs text-muted-foreground">
                          Earned: {credits?.totalCreditsEarned || 0}. Used: {credits?.totalCreditsUsed || 0}.
                        </span>
                      </DropdownMenuLabel>

                      <DropdownMenuSeparator />

                      <DropdownMenuItem asChild>
                        <Link href="/dashboard" prefetch={false} className="cursor-pointer gap-3 rounded-lg px-3 py-2.5">
                          <CreditCard aria-hidden="true" />
                          Dashboard
                        </Link>
                      </DropdownMenuItem>

                      <DropdownMenuItem asChild>
                        <Link href="/profile" prefetch={false} className="cursor-pointer gap-3 rounded-lg px-3 py-2.5">
                          <Settings aria-hidden="true" />
                          Profile settings
                        </Link>
                      </DropdownMenuItem>

                      {/* The menu closes and the result is announced by the status message at the
                          end of the header. A status region cannot sit inside the menu itself:
                          role="menu" only owns menu items, groups and separators. */}
                      <DropdownMenuItem
                        onSelect={handleRefreshCredits}
                        className="cursor-pointer gap-3 rounded-lg px-3 py-2.5"
                      >
                        <RefreshCw aria-hidden="true" />
                        Refresh credit balance
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />

                      {/* A real button with the menuitem role. Enter, Space and a click all reach
                          onSelect. The old markup put Clerk's click handler on a div nested inside
                          the item, where the keyboard never triggered it. */}
                      <DropdownMenuItem asChild onSelect={handleSignOut}>
                        <button
                          type="button"
                          className="w-full cursor-pointer gap-3 rounded-lg px-3 py-2.5 text-left font-medium text-red-700 dark:text-red-300"
                        >
                          <LogOut aria-hidden="true" />
                          Sign out
                        </button>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <>
                  {/* A text link from lg up; below that it is in the menu. */}
                  <Link
                    href="/sign-in"
                    className="hidden h-9 items-center whitespace-nowrap rounded-full px-1.5 text-sm font-medium text-foreground underline-offset-4 hover:underline lg:inline-flex xl:px-2"
                  >
                    Sign in
                  </Link>
                  {/* The one filled button: what a first-time visitor can do right now. */}
                  <Button size="sm" asChild className="hidden rounded-full sm:inline-flex">
                    <Link href="/tools/url-accessibility-auditor">Free site scan</Link>
                  </Button>
                </>
              )}

              {/* Radix adds aria-haspopup="dialog", aria-expanded and aria-controls, and sends
                  focus back here when the sheet closes. The name stays "Menu" in both states. */}
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn("rounded-full", !navCollapsed && "xl:hidden")}
                  aria-label="Menu"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
            </div>
          </div>
        </div>

        {/* Announces the result of "Refresh credit balance" once the account menu has closed.
            The sheet has a copy of its own, because everything outside a modal is hidden from
            assistive technology while it is open. */}
        <p role="status" className="sr-only">
          {isMobileMenuOpen ? "" : creditStatus}
        </p>
      </header>

      {/* The site menu: a Radix dialog. It is named by its title, focus is trapped inside it,
          the page behind is inert and hidden from assistive technology, Escape and the overlay
          close it, and focus goes back to the Menu button. The sheet's built-in close button is
          16px and unlabelled beyond "Close", so it is hidden ([&>button]:hidden) and the header
          row has a 40px "Close menu" button instead. */}
      <SheetContent
        side="right"
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          if (!searchAfterMenuRef.current) return;
          // Search was asked for from inside the menu. Skip the return to the Menu button and
          // open search, which sends focus to the Search button when it closes.
          searchAfterMenuRef.current = false;
          event.preventDefault();
          openSearch(searchButtonRef.current);
        }}
        className="flex w-full max-w-sm flex-col gap-0 p-0 [&>button]:hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <SheetTitle className="text-lg font-semibold">Menu</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label="Close menu">
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </SheetClose>
        </div>

        {isSignedIn && (
          <div className="border-b border-border bg-slate-50 px-5 py-4 dark:bg-slate-900/50">
            <div className="flex items-center gap-3">
              {user?.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt=""
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-full"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <UserRound className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user?.emailAddresses[0]?.emailAddress}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-blue-700 px-4 py-3 text-white">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Coins className="h-4 w-4" aria-hidden="true" />
                  Your credits
                </p>
                <p className="mt-1 text-2xl font-bold">{creditCount}</p>
                <p className="text-xs">
                  Earned: {credits?.totalCreditsEarned || 0}. Used: {credits?.totalCreditsUsed || 0}.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefreshCredits}
                aria-label="Refresh credit balance"
                className="shrink-0 rounded-full text-white hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-blue-700"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <p role="status" className="sr-only">
              {creditStatus}
            </p>
          </div>
        )}

        {/* relative: the scrolling box has to contain its absolutely positioned descendants. */}
        <nav aria-label="Main" className="relative flex-1 overflow-y-auto px-2 py-3">
          <ul className="space-y-1">
            <li>
              <Link
                href="/"
                prefetch={false}
                aria-current={pathname === "/" ? "page" : undefined}
                onClick={closeMenu}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold transition-colors hover:bg-primary/5",
                  pathname === "/" ? "text-blue-700 dark:text-primary" : "text-foreground"
                )}
              >
                <House className="h-5 w-5" aria-hidden="true" />
                Home
              </Link>
            </li>
            {navItems.map((item) =>
              item.children ? (
                <MenuSection
                  key={item.name}
                  item={item}
                  pathname={pathname}
                  // Starts open on the section the visitor is in; closed otherwise.
                  open={openSections[item.name] ?? isSectionActive(item, pathname)}
                  onToggle={() =>
                    setOpenSections((current) => ({
                      ...current,
                      [item.name]: !(current[item.name] ?? isSectionActive(item, pathname)),
                    }))
                  }
                  onNavigate={closeMenu}
                />
              ) : (
                <li key={item.name}>
                  <Link
                    href={item.href ?? "/"}
                    prefetch={false}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={closeMenu}
                    className={cn(
                      "flex min-h-12 items-center rounded-lg px-3 text-base font-semibold transition-colors hover:bg-primary/5",
                      isSectionActive(item, pathname) ? "text-blue-700 dark:text-primary" : "text-foreground"
                    )}
                  >
                    {item.name}
                  </Link>
                </li>
              )
            )}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-border px-5 py-4">
          {!isSignedIn && (
            <Button asChild className="w-full rounded-full">
              <Link href="/tools/url-accessibility-auditor" prefetch={false} onClick={closeMenu}>
                Free site scan
              </Link>
            </Button>
          )}

          {/* Contact is outside the auth check: the bar's Contact button is hidden below md, so
              without this it could not be reached on a phone. */}
          <Button variant="outline" asChild className="w-full rounded-full">
            <Link href="/contact" prefetch={false} onClick={closeMenu}>
              Contact
            </Link>
          </Button>

          {isSignedIn ? (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" asChild className="rounded-full">
                <Link href="/dashboard" prefetch={false} onClick={closeMenu}>
                  <CreditCard aria-hidden="true" />
                  Dashboard
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSignOut}
                className="rounded-full text-red-700 hover:text-red-700 dark:text-red-300 dark:hover:text-red-300"
              >
                <LogOut aria-hidden="true" />
                Sign out
              </Button>
            </div>
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/sign-in"
                prefetch={false}
                onClick={closeMenu}
                className="inline-flex min-h-6 items-center font-medium text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"
              >
                Sign in
              </Link>
            </p>
          )}

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1 justify-start rounded-full"
              onClick={() => {
                // The sheet closes first; its onCloseAutoFocus then opens search.
                searchAfterMenuRef.current = true;
                setIsMobileMenuOpen(false);
              }}
            >
              <Search aria-hidden="true" />
              Search the site
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </SheetContent>

      {searchRequested && (
        <SearchDialog
          open={isSearchOpen}
          onOpenChange={setIsSearchOpen}
          returnFocusRef={searchReturnRef}
          fallbackFocusRef={searchButtonRef}
        />
      )}
    </Sheet>
  );
}
