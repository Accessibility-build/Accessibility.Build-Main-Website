'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

// The only part of a blog post body that needs the browser: the copy button on a code block.
// Everything else in components/sanity/portable-text.tsx renders on the server.
export function CodeCopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    if (!code) return
    navigator.clipboard?.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-slate-400 transition-colors hover:text-white"
      aria-label="Copy code"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}
