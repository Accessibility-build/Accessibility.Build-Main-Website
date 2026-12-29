"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Palette,
  Copy,
  Download,
  CheckCircle,
  Link2,
  Shuffle,
  Sparkles,
  Eye,
  Settings,
  Save,
  AlertTriangle,
  BarChart3,
  Mail,
  Moon,
  Sun
} from "lucide-react"
import { SiteScanHandoff } from "@/components/tools/site-scan-handoff"
import { CVDFilterDefs } from "@/components/tools/palette-studio/cvd-defs"
import { formatRatio } from "@/lib/color/contrast-result"
import { CVD_LABELS, CVD_TYPES, cvdCssFilter, type CVDType } from "@/lib/color/cvd"
import {
  generateHarmonyPalette,
  hexToHsl,
  hslToHex,
  isColorHarmony,
  type ColorHarmony,
  type HarmonyPalette,
  type ShadeData,
} from "@/lib/color/harmony-palette"
import { normalizeHexInput } from "@/lib/color/parse-input"
import { formatUsd, lowestPrice, products } from "@/lib/products"

// The palette maths lives in lib/color/harmony-palette.ts so it can be tested
// (scripts/tools/test-color-tools.mts): the base color stays exactly as entered, shades are
// never duplicated, and input that is not a hex color never reaches a swatch.
type ColorData = ShadeData
type ColorPalette = HarmonyPalette

const DEFAULT_BASE = "#3b82f6"
const DEFAULT_HARMONY: ColorHarmony = "complementary"

const harmonyLabel = (harmony: string) => harmony.charAt(0).toUpperCase() + harmony.slice(1)

interface PreviewTokens {
  mode: "light" | "dark"
  name: string
  background: string
  surface: string
  raised: string
  foreground: string
  muted: string
  border: string
  primary: string
  primaryForeground: string
  primaryHover: string
  secondary: string
  secondaryForeground: string
  accent: string
  accentForeground: string
  success: string
  successForeground: string
  warning: string
  warningForeground: string
  danger: string
  dangerForeground: string
  focus: string
  disabled: string
  disabledForeground: string
}

export default function ColorPaletteGenerator() {
  // baseColor is always a real "#rrggbb" color. baseInput is whatever is in the text field,
  // which may be empty or half typed.
  const [baseColor, setBaseColor] = useState(DEFAULT_BASE)
  const [baseInput, setBaseInput] = useState(DEFAULT_BASE)
  const [baseError, setBaseError] = useState(false)
  const [harmony, setHarmony] = useState<ColorHarmony>(DEFAULT_HARMONY)
  // Built during render, so the default palette is in the server HTML and nothing below the
  // controls moves when the page hydrates.
  const [palette, setPalette] = useState<ColorPalette | null>(() =>
    generateHarmonyPalette(DEFAULT_BASE, DEFAULT_HARMONY)
  )
  const [copied, setCopied] = useState<string | null>(null)
  // Color vision preview: Search Console (Nov 2026) shows "color blind friendly palette
  // generator" at 11.8 and "color blind palette generator" at 19, and the tool had no way to
  // see a palette through a color vision deficiency. Uses the Machado 2009 SVG filters.
  const [cvd, setCvd] = useState<CVDType>("normal")
  const baseInputRef = useRef<HTMLInputElement>(null)

  // One polite status message: "Palette generated", "Copied #052861", "Copied CSS".
  const [status, setStatus] = useState("")
  const announce = (message: string) =>
    // A live region stays silent when its text does not change, so a repeat gets a
    // non-breaking space (character 160) appended to make it a new string.
    setStatus((previous) => (previous === message ? message + String.fromCharCode(160) : message))

  const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return { r, g, b }
  }

  // Calculate contrast ratio
  const getContrastRatio = (color1: string, color2: string): number => {
    const getLuminance = (rgb: { r: number; g: number; b: number }): number => {
      const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(c => {
        c = c / 255
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    const rgb1 = hexToRgb(color1)
    const rgb2 = hexToRgb(color2)
    const lum1 = getLuminance(rgb1)
    const lum2 = getLuminance(rgb2)
    const brightest = Math.max(lum1, lum2)
    const darkest = Math.min(lum1, lum2)
    
    return (brightest + 0.05) / (darkest + 0.05)
  }

  // The palette on screen always has a share link: /tools/color-palette-generator?color=3b82f6&harmony=triadic
  const shareUrl = (base: string, kind: ColorHarmony) => {
    const url = new URL(window.location.href)
    url.searchParams.set("color", base.slice(1))
    url.searchParams.set("harmony", kind)
    return url
  }

  // A shared link opens on its palette. Nothing is announced: it is the state the page loads in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const color = normalizeHexInput(params.get("color") ?? "")
    const kindParam = params.get("harmony")
    const kind = isColorHarmony(kindParam) ? kindParam : null
    if (!color && !kind) return

    const timer = window.setTimeout(() => {
      const base = color ?? DEFAULT_BASE
      const nextHarmony = kind ?? DEFAULT_HARMONY
      setBaseColor(base)
      setBaseInput(base)
      setHarmony(nextHarmony)
      setPalette(generateHarmonyPalette(base, nextHarmony))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  // Every way of choosing a valid base color goes through here, so the picker, the text
  // field and the palette can never disagree.
  const chooseBaseColor = (hex: string) => {
    setBaseColor(hex)
    setBaseInput(hex)
    setBaseError(false)
  }

  const handleBaseInput = (value: string) => {
    setBaseInput(value)
    const hex = normalizeHexInput(value)
    if (hex) {
      setBaseColor(hex)
      setBaseError(false)
    }
  }

  // Checked when the field is left, not on every keystroke: "#3b" is not an error, it is
  // somebody still typing. An empty field is only an error once Generate is pressed.
  const handleBaseBlur = () => {
    const hex = normalizeHexInput(baseInput)
    if (hex) {
      setBaseInput(hex)
      setBaseError(false)
    } else if (baseInput.trim() !== "") {
      setBaseError(true)
      announce("Base color not recognized. Enter a hex color such as #3b82f6.")
    }
  }

  // Runs at once. There used to be an 800 ms pretend delay here with the button disabled,
  // which threw keyboard focus back to the top of the document on every press.
  const generatePalette = () => {
    const base = normalizeHexInput(baseInput)
    const nextPalette = base ? generateHarmonyPalette(base, harmony) : null
    if (!base || !nextPalette) {
      setBaseError(true)
      baseInputRef.current?.focus()
      return
    }

    chooseBaseColor(base)
    setPalette(nextPalette)
    window.history.replaceState(window.history.state, "", shareUrl(base, harmony))
    announce(`Palette generated: ${harmonyLabel(harmony)} from ${base}.`)
  }

  const flagCopied = (key: string) => {
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  const copyText = (text: string, key: string, message: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        flagCopied(key)
        announce(message)
      },
      () => announce("Copy failed. Your browser blocked clipboard access.")
    )
  }

  const copyColor = (hex: string) => copyText(hex, hex, `Copied ${hex}`)

  const copyShareLink = () => {
    if (!palette) return
    copyText(shareUrl(palette.base, palette.harmony).toString(), "share", "Copied share link")
  }

  const copyPalette = () => {
    if (!palette) return

    const cssVars = `
/* ${palette.name} */
:root {
  /* Primary Colors */
${palette.primary.map((color, i) => `  --primary-${i * 100}: ${color.hex};`).join('\n')}
  
  /* Secondary Colors */
${palette.secondary.map((color, i) => `  --secondary-${i * 100}: ${color.hex};`).join('\n')}
  
  /* Accent Colors */
${palette.accent.map((color, i) => `  --accent-${i * 100}: ${color.hex};`).join('\n')}
  
  /* Neutral Colors */
${palette.neutral.map((color, i) => `  --neutral-${i * 100}: ${color.hex};`).join('\n')}
}
    `.trim()

    copyText(cssVars, 'palette', "Copied CSS")
  }

  const exportPalette = (format: string) => {
    if (!palette) return

    let content = ''
    const filename = `${palette.name.toLowerCase().replace(/\s+/g, '-')}`

    switch (format) {
      case 'css':
        content = `/* ${palette.name} */\n:root {\n`
        content += palette.primary.map((color, i) => `  --primary-${i * 100}: ${color.hex};`).join('\n') + '\n'
        content += palette.secondary.map((color, i) => `  --secondary-${i * 100}: ${color.hex};`).join('\n') + '\n'
        content += palette.accent.map((color, i) => `  --accent-${i * 100}: ${color.hex};`).join('\n') + '\n'
        content += palette.neutral.map((color, i) => `  --neutral-${i * 100}: ${color.hex};`).join('\n')
        content += '\n}'
        break
      
      case 'scss':
        content = `// ${palette.name}\n`
        content += palette.primary.map((color, i) => `$primary-${i * 100}: ${color.hex};`).join('\n') + '\n'
        content += palette.secondary.map((color, i) => `$secondary-${i * 100}: ${color.hex};`).join('\n') + '\n'
        content += palette.accent.map((color, i) => `$accent-${i * 100}: ${color.hex};`).join('\n') + '\n'
        content += palette.neutral.map((color, i) => `$neutral-${i * 100}: ${color.hex};`).join('\n')
        break
      
      case 'json':
        content = JSON.stringify({
          name: palette.name,
          harmony: palette.harmony,
          colors: {
            primary: palette.primary.map(c => ({ hex: c.hex, rgb: c.rgb, hsl: c.hsl, name: c.name })),
            secondary: palette.secondary.map(c => ({ hex: c.hex, rgb: c.rgb, hsl: c.hsl, name: c.name })),
            accent: palette.accent.map(c => ({ hex: c.hex, rgb: c.rgb, hsl: c.hsl, name: c.name })),
            neutral: palette.neutral.map(c => ({ hex: c.hex, rgb: c.rgb, hsl: c.hsl, name: c.name }))
          }
        }, null, 2)
        break
    }

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.${format}`
    a.click()
    URL.revokeObjectURL(url)
    announce(`Downloaded ${filename}.${format}`)
  }

  const randomizeBaseColor = () => {
    const randomHue = Math.floor(Math.random() * 360)
    const randomSat = 60 + Math.floor(Math.random() * 40) // 60-100%
    const randomLight = 40 + Math.floor(Math.random() * 30) // 40-70%
    const hex = hslToHex(randomHue, randomSat, randomLight)
    chooseBaseColor(hex)
    announce(`Base color set to ${hex}`)
  }

  const getReadableTextColor = (backgroundColor: string): string => {
    const darkText = "#111827"
    const lightText = "#ffffff"
    const darkContrast = getContrastRatio(backgroundColor, darkText)
    const lightContrast = getContrastRatio(backgroundColor, lightText)

    return darkContrast >= lightContrast ? darkText : lightText
  }

  const getContrastLevel = (foreground: string, background: string): string => {
    const ratio = getContrastRatio(foreground, background)

    if (ratio >= 7) return "AAA"
    if (ratio >= 4.5) return "AA"
    if (ratio >= 3) return "Large text"
    return "Check"
  }

  const getPreferredSwatch = (colors: ColorData[], fallback: string, preferredIndex: number): string => {
    return colors[preferredIndex]?.hex || colors[Math.floor(colors.length / 2)]?.hex || fallback
  }

  const getShiftedColor = (hex: string, shift: number): string => {
    const hsl = hexToHsl(hex)
    return hslToHex(hsl.h, hsl.s, Math.max(8, Math.min(94, hsl.l + shift)))
  }

  const getPreviewTokens = (activePalette: ColorPalette, mode: "light" | "dark"): PreviewTokens => {
    const neutralBase = activePalette.neutral[2]?.hex || "#6b7280"
    const neutralHsl = hexToHsl(neutralBase)
    const neutralSaturation = Math.min(neutralHsl.s, 24)
    const primary = getPreferredSwatch(activePalette.primary, baseColor, mode === "light" ? 1 : 3)
    const secondary = getPreferredSwatch(activePalette.secondary, "#2563eb", mode === "light" ? 1 : 3)
    const accent = getPreferredSwatch(activePalette.accent, "#7c3aed", mode === "light" ? 2 : 3)
    const background = mode === "light"
      ? hslToHex(neutralHsl.h, neutralSaturation, 97)
      : hslToHex(neutralHsl.h, neutralSaturation, 9)
    const surface = mode === "light"
      ? "#ffffff"
      : hslToHex(neutralHsl.h, neutralSaturation, 14)
    const raised = mode === "light"
      ? hslToHex(neutralHsl.h, neutralSaturation, 99)
      : hslToHex(neutralHsl.h, neutralSaturation, 19)
    const foreground = mode === "light"
      ? hslToHex(neutralHsl.h, neutralSaturation, 12)
      : hslToHex(neutralHsl.h, neutralSaturation, 94)
    const muted = mode === "light"
      ? hslToHex(neutralHsl.h, neutralSaturation, 34)
      : hslToHex(neutralHsl.h, neutralSaturation, 76)
    const border = mode === "light"
      ? hslToHex(neutralHsl.h, neutralSaturation, 84)
      : hslToHex(neutralHsl.h, neutralSaturation, 30)
    const disabled = mode === "light"
      ? hslToHex(neutralHsl.h, neutralSaturation, 88)
      : hslToHex(neutralHsl.h, neutralSaturation, 25)

    return {
      mode,
      name: mode === "light" ? "Light mode" : "Dark mode",
      background,
      surface,
      raised,
      foreground,
      muted,
      border,
      primary,
      primaryForeground: getReadableTextColor(primary),
      primaryHover: getShiftedColor(primary, mode === "light" ? -8 : 8),
      secondary,
      secondaryForeground: getReadableTextColor(secondary),
      accent,
      accentForeground: getReadableTextColor(accent),
      success: mode === "light" ? "#15803d" : "#22c55e",
      successForeground: getReadableTextColor(mode === "light" ? "#15803d" : "#22c55e"),
      warning: mode === "light" ? "#b45309" : "#f59e0b",
      warningForeground: getReadableTextColor(mode === "light" ? "#b45309" : "#f59e0b"),
      danger: mode === "light" ? "#b91c1c" : "#f87171",
      dangerForeground: getReadableTextColor(mode === "light" ? "#b91c1c" : "#f87171"),
      focus: accent,
      disabled,
      disabledForeground: getReadableTextColor(disabled)
    }
  }

  const renderContrastBadge = (label: string, foreground: string, background: string, tokens: PreviewTokens) => {
    const ratio = getContrastRatio(foreground, background)

    return (
      <span
        className="rounded-full border px-2.5 py-1 text-xs font-medium"
        style={{
          borderColor: tokens.border,
          backgroundColor: tokens.raised,
          color: tokens.foreground
        }}
      >
        {/* Truncated, not rounded: 4.46:1 must not read "4.5:1" beside a level below AA. */}
        {label}: {formatRatio(ratio)}:1 {getContrastLevel(foreground, background)}
      </span>
    )
  }

  const renderLivePreview = (tokens: PreviewTokens) => {
    const primaryHoverForeground = getReadableTextColor(tokens.primaryHover)
    const chartBars = [
      { label: "Text", value: 92, color: tokens.primary },
      { label: "UI", value: 74, color: tokens.secondary },
      { label: "Focus", value: 86, color: tokens.accent },
      { label: "Errors", value: 48, color: tokens.danger }
    ]

    const previewStyle: CSSProperties = {
      backgroundColor: tokens.background,
      color: tokens.foreground,
      borderColor: tokens.border
    }

    const surfaceStyle: CSSProperties = {
      backgroundColor: tokens.surface,
      color: tokens.foreground,
      borderColor: tokens.border
    }

    const raisedStyle: CSSProperties = {
      backgroundColor: tokens.raised,
      color: tokens.foreground,
      borderColor: tokens.border
    }

    const buttonBaseStyle: CSSProperties = {
      borderRadius: "0.5rem",
      minHeight: "2.5rem",
      padding: "0.625rem 0.875rem",
      fontWeight: 600
    }

    return (
      <div
        className="rounded-lg border p-4 md:p-5"
        style={previewStyle}
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {tokens.mode === "light" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
            <h3 className="text-base font-semibold">{tokens.name}</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {renderContrastBadge("Text", tokens.foreground, tokens.background, tokens)}
            {renderContrastBadge("Button", tokens.primaryForeground, tokens.primary, tokens)}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div
              className="rounded-lg border p-4"
              style={surfaceStyle}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Component states</p>
                  <p className="text-xs" style={{ color: tokens.muted }}>
                    Normal, hover, focus, and disabled controls.
                  </p>
                </div>
                <a
                  href="/tools/contrast-checker"
                  className="rounded text-sm font-semibold underline underline-offset-4"
                  style={{ color: tokens.primary }}
                >
                  WCAG contrast checker
                </a>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  className="transition-transform hover:-translate-y-0.5"
                  style={{
                    ...buttonBaseStyle,
                    backgroundColor: tokens.primary,
                    color: tokens.primaryForeground
                  }}
                >
                  Button
                </button>
                <button
                  type="button"
                  style={{
                    ...buttonBaseStyle,
                    backgroundColor: tokens.primaryHover,
                    color: primaryHoverForeground
                  }}
                >
                  Hover
                </button>
                <button
                  type="button"
                  style={{
                    ...buttonBaseStyle,
                    backgroundColor: tokens.surface,
                    color: tokens.primary,
                    border: `2px solid ${tokens.focus}`,
                    boxShadow: `0 0 0 4px ${tokens.focus}33`
                  }}
                >
                  Focus
                </button>
                <button
                  type="button"
                  disabled
                  style={{
                    ...buttonBaseStyle,
                    backgroundColor: tokens.disabled,
                    color: tokens.disabledForeground,
                    cursor: "not-allowed",
                    opacity: 0.72
                  }}
                >
                  Disabled
                </button>
              </div>
            </div>

            <div
              className="rounded-lg border p-4"
              style={surfaceStyle}
            >
              <div className="mb-3 flex items-center gap-2">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <p className="text-sm font-semibold">Form preview</p>
              </div>
              <div>
                <label htmlFor={`email-preview-${tokens.mode}`} className="mb-1 block text-sm font-medium">
                  Email address
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                  <input
                    id={`email-preview-${tokens.mode}`}
                    type="email"
                    value="alex@example.com"
                    readOnly
                    className="h-10 w-full min-w-0 flex-1 rounded-md border px-3 text-sm outline-none"
                    style={{
                      backgroundColor: tokens.raised,
                      color: tokens.foreground,
                      borderColor: tokens.focus,
                      boxShadow: `0 0 0 3px ${tokens.focus}2b`
                    }}
                  />
                  <button
                    type="button"
                    className="h-10 w-full shrink-0 sm:w-auto"
                    style={{
                      ...buttonBaseStyle,
                      minHeight: "2.5rem",
                      backgroundColor: tokens.secondary,
                      color: tokens.secondaryForeground
                    }}
                  >
                    Save
                  </button>
                </div>
                <p className="mt-2 text-xs" style={{ color: tokens.muted }}>
                  Focus ring uses the generated accent color.
                </p>
              </div>
            </div>

            {/* A picture of a success message, not a live region: the tool's one real status
                region is at the top of the component. */}
            <div
              className="rounded-lg border border-l-4 p-4"
              style={{
                ...raisedStyle,
                borderLeftColor: tokens.success
              }}
            >
              <div className="flex gap-3">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: tokens.success }} aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Success state</p>
                  <p className="text-sm" style={{ color: tokens.muted }}>
                    How alerts, status messages, and inline feedback look with these colors.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div
              className="rounded-lg border p-4"
              style={surfaceStyle}
            >
              <p className="text-sm font-semibold">Card preview</p>
              <p className="mt-1 text-sm" style={{ color: tokens.muted }}>
                Test how body copy, links, borders, and primary actions feel together.
              </p>
              <div className="mt-4 rounded-md border p-3" style={raisedStyle}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">Audit summary</p>
                    <p className="text-xs" style={{ color: tokens.muted }}>
                      18 checks passed
                    </p>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: tokens.success,
                      color: tokens.successForeground
                    }}
                  >
                    Good
                  </span>
                </div>
                <button
                  type="button"
                  className="mt-4 w-full"
                  style={{
                    ...buttonBaseStyle,
                    backgroundColor: tokens.primary,
                    color: tokens.primaryForeground
                  }}
                >
                  Review report
                </button>
              </div>
            </div>

            <div
              className="rounded-lg border p-4"
              style={surfaceStyle}
            >
              <div className="mb-3 flex items-center gap-2">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                <p className="text-sm font-semibold">Chart preview</p>
              </div>
              <div role="img" aria-label={`${tokens.name} chart color preview`} className="space-y-2">
                {chartBars.map((bar) => (
                  <div key={bar.label} className="grid grid-cols-[3.5rem_1fr_2rem] items-center gap-2 text-xs">
                    <span style={{ color: tokens.muted }}>{bar.label}</span>
                    <div
                      className="h-3 overflow-hidden rounded-full"
                      style={{ backgroundColor: tokens.disabled }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${bar.value}%`,
                          backgroundColor: bar.color
                        }}
                      />
                    </div>
                    <span className="text-right" style={{ color: tokens.muted }}>{bar.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rounded-lg border p-4"
              style={surfaceStyle}
            >
              <div className="flex gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: tokens.warning }} aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Warning state</p>
                  <p className="text-sm" style={{ color: tokens.muted }}>
                    Warning and error colors are checked against their text color before display.
                  </p>
                  <a
                    href="/wcag/1-4-3"
                    className="mt-2 inline-block rounded text-sm font-semibold underline underline-offset-4"
                    style={{
                      color: tokens.primary,
                      outline: `2px solid ${tokens.focus}`,
                      outlineOffset: "3px"
                    }}
                  >
                    WCAG 1.4.3 reference
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderColorGroup = (title: string, colors: ColorData[]) => (
    <div>
      <h3 className="font-semibold mb-3 text-lg">{title}</h3>
      <div className="space-y-3">
        {colors.map((color, index) => (
          // No aria-label: it used to replace everything below, so the color name, HSL and RGB
          // never reached a screen reader and the name did not match the visible text. The
          // name is now the visible text with a hidden "Copy" in front.
          <button
            key={`${title}-${color.hex}-${index}`}
            type="button"
            className="group relative w-full overflow-hidden rounded-lg border text-left transition-all hover:ring-2 hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            onClick={() => copyColor(color.hex)}
          >
            <span
              className="block h-16 w-full"
              style={{ backgroundColor: color.hex }}
              aria-hidden="true"
            />
            <span className="block p-3">
              <span className="flex items-center justify-between gap-2">
                <span>
                  <span className="block font-mono text-sm font-medium">
                    <span className="sr-only">Copy </span>
                    {color.hex}
                  </span>{" "}
                  <span className="block text-xs text-muted-foreground">
                    {color.name}
                    {color.role === "base" && ", base color"}
                  </span>
                </span>
                {copied === color.hex && (
                  <CheckCircle className="h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                )}
              </span>{" "}
              <span className="mt-2 block text-xs text-muted-foreground">
                <span className="block">HSL: {color.hsl.h}°, {color.hsl.s}%, {color.hsl.l}%</span>{" "}
                <span className="block">RGB: {color.rgb.r}, {color.rgb.g}, {color.rgb.b}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="sr-only">Color palette generation workspace</h2>
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>
      {/* Controls */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Generate Color Palette
          </CardTitle>
          <CardDescription>
            Build a palette from one base color using color theory, then check it in the live preview
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="base-color">Base Color</Label>
              <div className="flex gap-2">
                <Input
                  id="base-color"
                  type="color"
                  value={baseColor}
                  onChange={(e) => chooseBaseColor(e.target.value)}
                  className="w-20 h-10 p-1 border rounded"
                />
                <Input
                  ref={baseInputRef}
                  type="text"
                  aria-label="Base color hex code"
                  aria-invalid={baseError || undefined}
                  aria-describedby={baseError ? "base-color-error" : undefined}
                  value={baseInput}
                  onChange={(e) => handleBaseInput(e.target.value)}
                  onBlur={handleBaseBlur}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") generatePalette()
                  }}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="flex-1 font-mono"
                  placeholder="#3b82f6"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={randomizeBaseColor}
                  title="Random color"
                  aria-label="Random color"
                  className="shrink-0"
                >
                  <Shuffle className="h-4 w-4" />
                </Button>
              </div>
              {baseError && (
                <p id="base-color-error" className="text-sm text-destructive">
                  Enter a hex color such as #3b82f6 or #fff. Color names and rgb() values are not accepted here.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="harmony">Color Harmony</Label>
              <Select value={harmony} onValueChange={(value) => setHarmony(value as ColorHarmony)}>
                <SelectTrigger id="harmony" className="bg-background" aria-label="Color harmony">
                  <SelectValue placeholder="Select harmony" />
                </SelectTrigger>
                <SelectContent className="bg-background border">
                  <SelectItem value="complementary">Complementary</SelectItem>
                  <SelectItem value="analogous">Analogous</SelectItem>
                  <SelectItem value="triadic">Triadic</SelectItem>
                  <SelectItem value="monochromatic">Monochromatic</SelectItem>
                  <SelectItem value="split-complementary">Split Complementary</SelectItem>
                  <SelectItem value="tetradic">Tetradic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button
                onClick={generatePalette}
                className="flex-1"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Generate
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {palette && (
        <div className="space-y-8">
          {/* Palette Overview */}
          <Card>
            <CardHeader>
              <div className="flex flex-col items-start gap-4 md:!flex-row md:items-center md:justify-between md:gap-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="h-5 w-5" />
                    {palette.name}
                  </CardTitle>
                  <CardDescription>
                    {harmonyLabel(palette.harmony)} color harmony from {palette.base}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                  <Button
                    variant="outline"
                    onClick={copyPalette}
                  >
                    {copied === 'palette' ? (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy CSS
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={copyShareLink}
                  >
                    {copied === 'share' ? (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                        Link copied
                      </>
                    ) : (
                      <>
                        <Link2 className="mr-2 h-4 w-4" />
                        Copy share link
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => exportPalette('json')}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Export JSON
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {renderColorGroup("Primary", palette.primary)}
                {renderColorGroup("Secondary", palette.secondary)}
                {renderColorGroup("Accent", palette.accent)}
                {renderColorGroup("Neutral", palette.neutral)}
              </div>
            </CardContent>
          </Card>

          {/* Live UI Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Live UI Preview
              </CardTitle>
              <CardDescription>
                See the palette applied to real interface states before using it in a design system.
              </CardDescription>
              <div className="mt-3 flex flex-col gap-1 sm:max-w-xs">
                <label htmlFor="cvd-preview" className="text-sm font-medium">
                  Preview with color vision
                </label>
                <select
                  id="cvd-preview"
                  value={cvd}
                  onChange={(e) => setCvd(e.target.value as CVDType)}
                  aria-describedby="cvd-preview-hint"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {CVD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {CVD_LABELS[t]}
                    </option>
                  ))}
                </select>
                <p id="cvd-preview-hint" className="text-xs text-muted-foreground">
                  Simulates how people with color blindness see the preview. Contrast figures are calculated from the original colors.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <CVDFilterDefs />
              <div className="grid grid-cols-1 gap-6" style={{ filter: cvdCssFilter(cvd) ?? undefined }}>
                {renderLivePreview(getPreviewTokens(palette, "light"))}
                {renderLivePreview(getPreviewTokens(palette, "dark"))}
              </div>
            </CardContent>
          </Card>

          {/* Export Options */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Export Palette
              </CardTitle>
              <CardDescription>
                Download your palette in various formats for different tools
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button
                  variant="outline"
                  onClick={() => exportPalette('css')}
                  className="h-auto p-4 flex flex-col items-center gap-2"
                >
                  <Settings className="h-6 w-6" />
                  <span>CSS Variables</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => exportPalette('scss')}
                  className="h-auto p-4 flex flex-col items-center gap-2"
                >
                  <Settings className="h-6 w-6" />
                  <span>SCSS Variables</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => exportPalette('json')}
                  className="h-auto p-4 flex flex-col items-center gap-2"
                >
                  <Save className="h-6 w-6" />
                  <span>JSON Data</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={copyPalette}
                  className="h-auto p-4 flex flex-col items-center gap-2"
                >
                  <Copy className="h-6 w-6" />
                  <span>Copy CSS</span>
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Want the reasoning behind these checks?{" "}
                <Link
                  href="/courses/accessible-design"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  Accessible Design for Designers
                </Link>
                , our online course, covers color and contrast alongside typography, focus states and forms. It is still in development.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Share these colors as a guide</CardTitle>
              <CardDescription>
                The Brand Color Kit shows your team which pairs are safe for text, buttons and charts. It is a PDF guide with Figma and slide files. {formatUsd(lowestPrice(products.brandColorKit))}, one payment.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="min-h-[44px]">
                <Link href={`${products.brandColorKit.route}#colors=${[palette.primary, palette.secondary, palette.accent].map((shades) => (shades.find((s) => s.role === "base") ?? shades[0]).hex.replace("#", "")).join(",")}`}>
                  Try it with these colors
                </Link>
              </Button>
            </CardContent>
          </Card>

          <SiteScanHandoff
            source="color_palette_generator"
            headingLevel="h3"
            heading="Your palette passes. Does your live site?"
            body="A palette that meets WCAG on paper still fails in production when a brand color lands on the wrong background, a disabled state drops below 3:1, or text sits on an image. Paste a page and see the contrast and other WCAG failures that are actually shipping."
          />

          {/* Accessibility Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Accessibility Notes
              </CardTitle>
              <CardDescription>
                Important considerations for using these colors
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Remember:</strong> Always test color combinations for sufficient contrast before using them in your designs. 
                  Use our <a href="/tools/contrast-checker" className="text-primary underline underline-offset-4">WCAG color contrast checker</a> to validate 
                  text and background color combinations meet WCAG requirements.
                </AlertDescription>
              </Alert>
              
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <h4 className="mb-2 flex items-center gap-2 font-semibold">
                    <CheckCircle className="h-4 w-4 text-green-600" aria-hidden="true" />
                    Good Practices:
                  </h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Test with real users</li>
                    <li>• Ensure 4.5:1 contrast for normal text</li>
                    <li>• Use tools to verify accessibility</li>
                    <li>• Consider colorblind users</li>
                  </ul>
                </div>
                <div>
                  <h4 className="mb-2 flex items-center gap-2 font-semibold">
                    <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    Avoid:
                  </h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Relying only on color for information</li>
                    <li>• Very bright or saturated backgrounds</li>
                    <li>• Red-green combinations for critical info</li>
                    <li>• Insufficient contrast ratios</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
