"use client"

import { useRef, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { Search } from "lucide-react"
import { Button, type ButtonProps } from "@/components/ui/button"
import { openSiteSearch } from "@/lib/search/open"

// A button that opens the site search from inside a page (the 404 page uses it).
//
// The search dialog belongs to the header, so the button asks the header to open it and names
// itself as the trigger: focus comes back here when search closes. On a layout with no site
// header nothing answers, and the button opens a dialog of its own instead.

const SearchDialog = dynamic(() => import("@/components/search/search-dialog").then((module) => module.SearchDialog), {
  ssr: false,
})

interface SearchTriggerProps extends Omit<ButtonProps, "onClick" | "type" | "asChild"> {
  children?: ReactNode
}

export function SearchTrigger({ children = "Search the site", variant = "outline", ...props }: SearchTriggerProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [ownDialog, setOwnDialog] = useState<"unused" | "open" | "closed">("unused")

  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant={variant}
        aria-haspopup="dialog"
        onClick={() => {
          if (!openSiteSearch(buttonRef.current)) setOwnDialog("open")
        }}
        {...props}
      >
        <Search aria-hidden="true" />
        {children}
      </Button>
      {ownDialog !== "unused" ? (
        <SearchDialog
          open={ownDialog === "open"}
          onOpenChange={(open) => setOwnDialog(open ? "open" : "closed")}
          returnFocusRef={buttonRef}
        />
      ) : null}
    </>
  )
}
