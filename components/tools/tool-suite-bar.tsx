"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Check, ChevronDown, ChevronRight, Copy, Grid2X2, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "sonner"
import { getToolBySlug, getToolHref, toolCatalog, toolCategories } from "@/lib/tool-catalog"
import {
  readFavoriteTools,
  recordRecentTool,
  subscribeToToolPreferences,
  toggleFavoriteTool,
} from "@/lib/tools/favorites"
import { ToolIcon } from "@/components/tools/tool-icon"

export function ToolSuiteBar() {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [copied, setCopied] = useState(false)
  const slug = pathname.split("/").filter(Boolean)[1] || ""
  const currentTool = getToolBySlug(slug)

  useEffect(() => subscribeToToolPreferences(() => setFavorites(readFavoriteTools())), [])

  useEffect(() => {
    if (currentTool) recordRecentTool(currentTool.slug)
  }, [currentTool])

  // The next tool in the same category, wrapping round: someone checking contrast wants the
  // next testing tool, not whatever happens to follow it in the catalogue.
  const nextTool = useMemo(() => {
    if (!currentTool) return null
    const sameCategory = toolCatalog.filter((tool) => tool.category === currentTool.category)
    if (sameCategory.length < 2) return null
    const index = sameCategory.findIndex((tool) => tool.slug === currentTool.slug)
    return sameCategory[(index + 1) % sameCategory.length]
  }, [currentTool])
  const isFavorite = currentTool ? favorites.includes(currentTool.slug) : false

  if (!currentTool) return null

  const toggleFavorite = () => {
    const { favorites: next, saved } = toggleFavoriteTool(currentTool.slug)
    setFavorites(next)
    toast.success(saved ? "Saved to your tools" : "Removed from saved tools")
  }

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    toast.success("Tool link copied")
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <TooltipProvider>
      {/* Not sticky: the site header already is, and two stacked sticky bars took 145px of every
          tool page. This bar scrolls away with the page and "All tools" stays in the header.
          mt-6: the header is sticky at top-4, so it is drawn 16px below the space it takes in the
          flow and covered this bar's top 16px. The margin clears that and leaves an 8px gap. */}
      <div className="mt-6 border-b border-slate-200 bg-background dark:border-slate-800">
        <div className="container-wide flex min-h-14 items-center gap-2 py-2">
          <Button variant="ghost" size="sm" asChild className="shrink-0">
            <Link href="/tools" aria-label="All tools">
              <Grid2X2 aria-hidden="true" />
              <span className="hidden sm:inline">All tools</span>
            </Link>
          </Button>

          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />

          <Popover open={open} onOpenChange={setOpen}>
            {/* The name starts with the visible text (the short title), so speech input users can
                say what they see (WCAG 2.5.3). */}
            <PopoverTrigger asChild aria-label={`${currentTool.shortTitle}: choose another tool`}>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="min-w-0 flex-1 justify-between sm:max-w-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <ToolIcon name={currentTool.icon} className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" />
                  <span className="truncate">{currentTool.shortTitle}</span>
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" aria-label="Choose a tool" className="w-[min(92vw,420px)] p-0">
              <Command label="Find a tool">
                <CommandInput placeholder="Find a tool..." />
                <CommandList label="Tools" className="max-h-[420px]">
                  <CommandEmpty>No matching tools.</CommandEmpty>
                  {toolCategories.map((category) => (
                    <CommandGroup key={category} heading={category}>
                      {toolCatalog
                        .filter((tool) => tool.category === category)
                        .map((tool) => (
                          <CommandItem
                            key={tool.slug}
                            value={`${tool.title} ${tool.keywords.join(" ")}`}
                            onSelect={() => {
                              setOpen(false)
                              router.push(getToolHref(tool))
                            }}
                            // cmdk puts data-disabled="false" on every option and the shared
                            // CommandItem styles data-[disabled] by presence, which fades each
                            // one to half strength and turns the pointer off. Put both back.
                            className="cursor-pointer gap-3 py-2.5 data-[disabled]:pointer-events-auto data-[disabled]:opacity-100"
                          >
                            <ToolIcon name={tool.icon} className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                            <span className="min-w-0 flex-1 truncate">{tool.title}</span>
                            {tool.slug === currentTool.slug && (
                              <>
                                <Check className="h-4 w-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                                <span className="sr-only">(current tool)</span>
                              </>
                            )}
                          </CommandItem>
                        ))}
                    </CommandGroup>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={toggleFavorite} aria-label={isFavorite ? "Remove from saved tools" : "Save tool"}>
                  <Star className={isFavorite ? "fill-amber-400 text-amber-700 dark:text-amber-400" : ""} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isFavorite ? "Remove from saved tools" : "Save tool"}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={copyLink} aria-label="Copy tool link">
                  {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy tool link</TooltipContent>
            </Tooltip>

            {nextTool && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={getToolHref(nextTool)} aria-label={`Next tool: ${nextTool.title}`}>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Next in {nextTool.category.toLowerCase()}: {nextTool.shortTitle}</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
