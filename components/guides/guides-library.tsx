"use client"

import { useId, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { MousePointerClick, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { GuideToc } from "@/components/guides/guide-toc"
import type { GuideCategory, GuideEntry, GuideLevel } from "@/lib/guides/catalog"

/**
 * The /guides library: a sticky topic rail, and every guide grouped by topic
 * with a search box and two filters. All guides are in the server-rendered
 * HTML; filtering only hides them in the browser.
 */

const LEVELS: GuideLevel[] = ["Beginner", "Intermediate", "Advanced"]

const control =
  "border-slate-500 bg-white text-slate-900 dark:border-slate-500 dark:bg-slate-950 dark:text-white"

function matches(guide: GuideEntry, category: GuideCategory, words: string[]) {
  const text = [guide.title, guide.description, category.label, ...guide.topics].join(" ").toLowerCase()
  return words.every((word) => text.includes(word))
}

export function GuidesLibrary({ categories }: { categories: GuideCategory[] }) {
  const [query, setQuery] = useState("")
  const [demoOnly, setDemoOnly] = useState(false)
  const [level, setLevel] = useState<GuideLevel | "">("")
  const searchRef = useRef<HTMLInputElement>(null)
  const searchId = useId()
  const demoId = useId()
  const levelId = useId()

  const total = useMemo(() => categories.reduce((sum, c) => sum + c.guides.length, 0), [categories])
  const demoTotal = useMemo(
    () => categories.reduce((sum, c) => sum + c.guides.filter((g) => g.demo).length, 0),
    [categories],
  )

  const visible = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return categories
      .map((category) => ({
        ...category,
        guides: category.guides.filter(
          (guide) => (!demoOnly || guide.demo) && (!level || guide.level === level) && matches(guide, category, words),
        ),
      }))
      .filter((category) => category.guides.length > 0)
  }, [categories, query, demoOnly, level])

  const shown = visible.reduce((sum, c) => sum + c.guides.length, 0)
  const filtered = Boolean(query.trim() || demoOnly || level)
  const toc = useMemo(
    () => visible.map((c) => ({ id: c.slug, label: c.label, count: c.guides.length })),
    [visible],
  )

  const clear = () => {
    setQuery("")
    setDemoOnly(false)
    setLevel("")
    // The button that was pressed disappears, so put focus somewhere useful.
    searchRef.current?.focus()
  }

  return (
    <div className="lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-16">
      {/* A direct grid item, so it is as tall as the list and its sticky rail can follow. */}
      <GuideToc entries={toc} heading="Topics" />

      <div className="min-w-0">
        <form
          role="search"
          aria-label="Guides"
          onSubmit={(event) => event.preventDefault()}
          className="grid gap-4 rounded-xl border border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900 sm:p-5 md:grid-cols-[minmax(0,1fr)_11rem] xl:grid-cols-[minmax(0,1fr)_11rem_auto] xl:items-end"
        >
          <div>
            <label htmlFor={searchId} className="block text-sm font-semibold text-slate-900 dark:text-white">
              Search guides
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600 dark:text-slate-400"
                aria-hidden="true"
              />
              <Input
                ref={searchRef}
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
                className={`h-11 pl-9 text-base md:text-sm ${control}`}
              />
            </div>
          </div>
          <div>
            <label htmlFor={levelId} className="block text-sm font-semibold text-slate-900 dark:text-white">
              Level
            </label>
            <select
              id={levelId}
              value={level}
              onChange={(event) => setLevel(event.target.value as GuideLevel | "")}
              className={`mt-1.5 h-11 w-full rounded-md border px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm ${control}`}
            >
              <option value="">Any level</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="flex min-h-11 items-center gap-2.5 md:col-span-2 xl:col-span-1">
            <Checkbox
              id={demoId}
              checked={demoOnly}
              onCheckedChange={(checked) => setDemoOnly(checked === true)}
              className="h-5 w-5 border-slate-600 dark:border-slate-400"
            />
            <label htmlFor={demoId} className="cursor-pointer py-2 text-sm font-semibold text-slate-900 dark:text-white">
              With a live demo <span className="font-normal text-slate-700 dark:text-slate-300">({demoTotal})</span>
            </label>
          </div>
        </form>

        <div className="mt-4 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-700 dark:text-slate-300">
          <p role="status">
            {filtered
              ? shown === 0
                ? "No guides match."
                : `Showing ${shown} of ${total} guides.`
              : `Showing all ${total} guides.`}
          </p>
          {filtered ? (
            <Button type="button" variant="outline" size="sm" onClick={clear}>
              Clear filters
            </Button>
          ) : null}
        </div>

        {visible.map((category) => (
          <section
            key={category.slug}
            id={category.slug}
            aria-labelledby={`${category.slug}-heading`}
            className="scroll-mt-24 pt-12 first-of-type:pt-8"
          >
            <h2
              id={`${category.slug}-heading`}
              className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {category.label}
            </h2>
            <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{category.blurb}</p>
            <ul className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {category.guides.map((guide) => (
                <GuideCard key={guide.href} guide={guide} />
              ))}
            </ul>
          </section>
        ))}

        {shown === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-300 p-6 dark:border-slate-700">
            <p className="font-semibold text-slate-900 dark:text-white">Nothing here covers that yet.</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Try a shorter word, such as a component name or a WCAG number, or clear the filters.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function GuideCard({ guide }: { guide: GuideEntry }) {
  return (
    <li className="relative flex flex-col rounded-xl border border-slate-300 bg-white p-5 transition-colors hover:border-blue-600 hover:bg-slate-50 has-[a:focus-visible]:outline has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:hover:border-blue-400 dark:hover:bg-slate-900 dark:has-[a:focus-visible]:outline-blue-400">
      <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-white">
        {/* The whole card is the target; the link's own text stays its name. */}
        <Link href={guide.href} className="outline-none after:absolute after:inset-0 after:rounded-xl">
          {guide.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{guide.description}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 text-sm text-slate-700 dark:text-slate-300">
        {guide.demo ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
            <MousePointerClick className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Live demo
          </span>
        ) : null}
        <span>{guide.level}</span>
        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
          /
        </span>
        <span>{guide.minutes} min read</span>
      </div>
    </li>
  )
}
