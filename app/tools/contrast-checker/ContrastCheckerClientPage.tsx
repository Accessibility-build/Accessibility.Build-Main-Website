"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Check,
  ChevronDown,
  Copy,
  Eye,
  Info,
  Palette,
  RefreshCw,
  Zap,
} from "lucide-react";
import { apcaContrast } from "@/lib/color/apca";
import {
  APCA_TARGETS,
  WCAG_TARGETS,
  apcaResult,
  formatMeasured,
  metLabel,
  targetsFor,
  wcagResult,
  type ContrastMetric,
} from "@/lib/color/contrast-result";
import {
  buildRecommendations,
  readyMadePairs,
  type Recommendation,
  type RecommendationGroup,
} from "@/lib/color/contrast-suggest";
import { compositeOver, contrastRatioWCAG } from "@/lib/color/oklch";
import { parseColorInput, rgbBytesToHex } from "@/lib/color/parse-input";
import { cn } from "@/lib/utils";


/**
 * Parse #RRGGBB or the #RGB shorthand. The shorthand used to pass validation
 * and then fall through to black here, so "#FFF on #000" reported 1:1 with no
 * error shown.
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.trim().replace(/^#/, "");
  const full = /^[a-f\d]{3}$/i.test(value)
    ? value
        .split("")
        .map((digit) => digit + digit)
        .join("")
    : value;
  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(full);
  return result
    ? {
        r: Number.parseInt(result[1], 16),
        g: Number.parseInt(result[2], 16),
        b: Number.parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
}

/**
 * One colour field: what is in the text box, plus the last colour that could be read from it.
 * The text may be empty or half typed; `hex` never is, so the result, the preview and the
 * native colour picker always have a real colour to work with. Unreadable text used to be
 * measured as black without a word.
 */
interface ColorField {
  text: string;
  /** "#rrggbb", lower case. */
  hex: string;
  /** 0 to 1, from 8-digit hex or the alpha part of rgb() and hsl(). */
  alpha: number;
  status: "ok" | "empty" | "invalid";
}

const solidField = (hex: string): ColorField => ({
  text: hex,
  hex,
  alpha: 1,
  status: "ok",
});

/** Read typed or pasted text. Text that cannot be read keeps the previous colour and says why. */
const typedField = (previous: ColorField, text: string): ColorField => {
  const parsed = parseColorInput(text);
  if (!parsed.ok) return { ...previous, text, status: parsed.reason };
  return { text, hex: parsed.hex, alpha: parsed.alpha, status: "ok" };
};

const alphaByte = (alpha: number) =>
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");

const RECOMMENDATION_GROUPS: {
  id: RecommendationGroup;
  heading: string;
  dot: string;
}[] = [
  {
    id: "keep-background",
    heading: "Keep background, adjust text color",
    dot: "bg-blue-500",
  },
  {
    id: "keep-foreground",
    heading: "Keep text color, adjust background",
    dot: "bg-green-500",
  },
  { id: "alternative", heading: "Other pairs that pass", dot: "bg-orange-500" },
];

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export default function ContrastCheckerPage() {
  const [fgField, setFgField] = useState<ColorField>(() => solidField("#000000"));
  const [bgField, setBgField] = useState<ColorField>(() => solidField("#ffffff"));
  const [copied, setCopied] = useState(false);
  const [contrastMethod, setContrastMethod] = useState<"wcag22" | "apca">("wcag22");
  const [textSize, setTextSize] = useState<"normal" | "large">("normal");

  // A background is measured as a solid colour: alpha typed for it is ignored and the field says
  // so. A translucent foreground is flattened onto the background first, which is what a browser
  // paints and so what a reader sees.
  const background = bgField.hex;
  const foreground =
    fgField.alpha < 1
      ? compositeOver(fgField.hex, fgField.alpha, background)
      : fgField.hex;

  const setForeground = (hex: string) => setFgField(solidField(hex));
  const setBackground = (hex: string) => setBgField(solidField(hex));

  // Shareable links: /tools/contrast-checker?fg=1f2937&bg=ffffff (with or without #).
  // Search Console shows people pasting colour pairs into the query ("color contrast checker
  // #3844ba #f4efeb"), so a pair should be linkable and survive a reload.
  const [urlReady, setUrlReady] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const read = (key: string, previous: ColorField) => {
      const raw = params.get(key)?.trim();
      if (!raw) return previous;
      const parsed = parseColorInput(raw);
      if (!parsed.ok || parsed.format !== "hex") return previous;
      return parsed.alpha < 1
        ? typedField(previous, `${parsed.hex}${alphaByte(parsed.alpha)}`)
        : solidField(parsed.hex);
    };
    const timer = window.setTimeout(() => {
      setFgField((previous) => read("fg", previous));
      setBgField((previous) => read("bg", previous));
      setUrlReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!urlReady) return;
    const url = new URL(window.location.href);
    url.searchParams.set(
      "fg",
      `${fgField.hex.slice(1)}${fgField.alpha < 1 ? alphaByte(fgField.alpha) : ""}`
    );
    url.searchParams.set("bg", background.slice(1));
    window.history.replaceState(window.history.state, "", url);
  }, [fgField.hex, fgField.alpha, background, urlReady]);

  // Both readings come from the unrounded measurement. The figure on screen is truncated, never
  // rounded up: 4.4996:1 fails 4.5:1 and used to be printed as "4.5:1" beside "Not met".
  const metric: ContrastMetric = contrastMethod === "wcag22" ? "wcag" : "apca";
  const wcag = useMemo(
    () => wcagResult(contrastRatioWCAG(foreground, background), textSize),
    [foreground, background, textSize]
  );
  // APCA Lc from the shared, spec-following implementation in lib/color/apca.ts. Takes hex
  // colours because APCA uses its own screen-luminance model, not WCAG 2 relative luminance.
  // The local version this replaced reused WCAG luminance with the wrong exponents and
  // offsets. Reference values: #000 on #fff = 106.0, #fff on #000 = -107.9.
  // APCA is presented as experimental guidance, not a WCAG 3 conformance result.
  const apca = useMemo(
    () => apcaResult(apcaContrast(foreground, background), textSize),
    [foreground, background, textSize]
  );
  const wcagAA = metric === "wcag" ? wcag.aa : apca.primary;
  const wcagAAA = metric === "wcag" ? wcag.aaa : apca.enhanced;
  const measured = metric === "wcag" ? `${wcag.display}:1` : `${apca.display} Lc`;

  // One polite status message for everything that changes without a page load.
  const [announcement, setAnnouncement] = useState("");
  const announce = (message: string) =>
    // A live region stays silent when its text does not change, so a repeat gets a
    // non-breaking space (character 160) appended to make it a new string.
    setAnnouncement((previous) =>
      previous === message ? message + String.fromCharCode(160) : message
    );

  // The result changes as colours are typed or dragged, so it is announced once the changes
  // pause. The state the page opened with is not news and is never announced.
  const summary = useMemo(() => {
    const met = (value: boolean) => (value ? "met" : "not met");
    const parts: string[] = [];
    if (fgField.status === "invalid") {
      parts.push(`Foreground value not recognized, still using ${fgField.hex}.`);
    }
    if (bgField.status === "invalid") {
      parts.push(`Background value not recognized, still using ${background}.`);
    }
    parts.push(`${foreground} on ${background}.`);
    if (metric === "wcag") {
      parts.push(
        `Contrast ratio ${wcag.display} to 1.`,
        `AA for ${textSize} text ${met(wcag.aa)}.`,
        `AAA for ${textSize} text ${met(wcag.aaa)}.`,
        `Non-text contrast, 3 to 1, ${met(wcag.nonText)}.`
      );
    } else {
      parts.push(
        `APCA estimate ${apca.display} Lc.`,
        `Primary target for ${textSize} text ${met(apca.primary)}.`,
        `Enhanced target ${met(apca.enhanced)}.`
      );
    }
    return parts.join(" ");
  }, [fgField.status, fgField.hex, bgField.status, foreground, background, metric, wcag, apca, textSize]);

  const lastSummary = useRef<string | null>(null);
  useEffect(() => {
    if (!urlReady) return;
    if (lastSummary.current === null) {
      lastSummary.current = summary;
      return;
    }
    if (lastSummary.current === summary) return;
    const timer = window.setTimeout(() => {
      lastSummary.current = summary;
      setAnnouncement(summary);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [summary, urlReady]);

  // RGB values for sliders, read from the colours themselves
  const foregroundRGB = useMemo(() => hexToRgb(fgField.hex), [fgField.hex]);
  const backgroundRGB = useMemo(() => hexToRgb(background), [background]);

  // Update hex when RGB changes
  const updateForegroundFromRGB = (newRGB: {
    r: number;
    g: number;
    b: number;
  }) => {
    setForeground(rgbBytesToHex(newRGB.r, newRGB.g, newRGB.b));
  };

  const updateBackgroundFromRGB = (newRGB: {
    r: number;
    g: number;
    b: number;
  }) => {
    setBackground(rgbBytesToHex(newRGB.r, newRGB.g, newRGB.b));
  };

  // The line under a colour field: an error for text that cannot be read, otherwise a note
  // when the field is empty or carries an alpha channel.
  const fieldNote = (
    which: "foreground" | "background",
    field: ColorField
  ): { tone: "error" | "note"; text: string } | null => {
    if (field.status === "invalid") {
      const typed = field.text.trim();
      const shown = typed.length > 24 ? `${typed.slice(0, 24)}...` : typed;
      return {
        tone: "error",
        text: `"${shown}" is not a color this tool can read. Use hex, rgb() or hsl(). Results still use ${field.hex}.`,
      };
    }
    if (field.status === "empty") {
      return {
        tone: "note",
        text: `Enter a color. Results still use ${field.hex}.`,
      };
    }
    if (field.alpha < 1) {
      const percent = Math.round(field.alpha * 100);
      return {
        tone: "note",
        text:
          which === "foreground"
            ? `${percent}% opaque. Measured as ${foreground}, the color it makes over the background.`
            : `Alpha is ignored for a background. Measured as solid ${field.hex}.`,
      };
    }
    return null;
  };
  const fgNote = fieldNote("foreground", fgField);
  const bgNote = fieldNote("background", bgField);

  // Leaving a field tidies what was typed into plain hex ("1a73e8" becomes "#1a73e8").
  // A colour with alpha keeps its text, because the hex alone would lose the alpha.
  const tidyField = (field: ColorField): ColorField =>
    field.status === "ok" && field.alpha === 1 ? solidField(field.hex) : field;

  // Copy color combination
  const copyColorCombination = () => {
    const standard = metric === "wcag" ? "WCAG 2.2 contrast ratio" : "Experimental APCA estimate";
    const lines = [
      `Foreground: ${foreground}`,
      `Background: ${background}`,
      `${standard}: ${measured}`,
      `Text Size: ${textSize}`,
      `Primary target: ${metLabel(wcagAA)}`,
      `Enhanced target: ${metLabel(wcagAAA)}`,
    ];
    if (metric === "wcag") {
      lines.push(`Non-text contrast (3:1): ${metLabel(wcag.nonText)}`);
    }
    navigator.clipboard.writeText(lines.join("\n")).then(
      () => {
        setCopied(true);
        announce("Results copied.");
        setTimeout(() => setCopied(false), 2000);
      },
      () => announce("Copy failed. Your browser blocked clipboard access.")
    );
  };

  // null follows the result: the list opens by itself while the pair misses its target. A press
  // on the toggle is an explicit choice and holds until a suggestion is applied.
  const [showRecommendations, setShowRecommendations] = useState<
    boolean | null
  >(null);
  const recommendationsOpen = showRecommendations ?? !wcagAA;
  const recommendationsToggleRef = useRef<HTMLButtonElement>(null);

  // Built in lib/color/contrast-suggest.ts, where every row is re-measured before it is
  // returned. The grey offered for 7:1 on white used to be #737373, which is 4.74:1.
  const recommendations = useMemo(
    () =>
      recommendationsOpen
        ? buildRecommendations({ fg: foreground, bg: background, textSize, metric })
        : [],
    [recommendationsOpen, foreground, background, textSize, metric]
  );

  // A ready-made pair that passes the current target. The list is measured first: two of the
  // pairs this button used to pick from (red on light red, green on light green) fail 4.5:1.
  const generateAccessibleColors = () => {
    const passing = readyMadePairs(metric, targetsFor(metric, textSize).primary);
    const fresh = passing.filter(
      (pair) => pair.fg !== foreground || pair.bg !== background
    );
    const pool = fresh.length > 0 ? fresh : passing;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return;
    setForeground(pick.fg);
    setBackground(pick.bg);
  };

  // Apply recommended color combination
  const applyRecommendation = (rec: Recommendation) => {
    setForeground(rec.fg);
    setBackground(rec.bg);
    setShowRecommendations(null);
    // The row that was pressed is about to leave the page, which used to drop focus to the
    // top of the document. The toggle stays mounted, so focus goes there.
    recommendationsToggleRef.current?.focus();
  };

  // Swap colors
  const swapColors = () => {
    const tempFg = foreground;
    const tempBg = background;
    setForeground(tempBg);
    setBackground(tempFg);
  };

  // Generate random colors
  const generateRandomColors = () => {
    const randomHex = () => {
      return `#${Math.floor(Math.random() * 16777215)
        .toString(16)
        .padStart(6, "0")}`;
    };

    setForeground(randomHex());
    setBackground(randomHex());
  };

  return (
    <div className="container-wide py-12">
      {/* The ratio and its pass or fail lines used to change in silence. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Heading */}
      <div className="max-w-4xl mx-auto text-center mb-12">
        <div
          className="
      flex gap-3 mb-4 max-w-full

      xs:flex-col xs:items-start xs:gap-2 xs:text-left
      
      md:!flex-row md:items-center
    "
        >
          <Palette
            className="
        text-primary
        xs:h-8 xs:w-8
        xs2:h-9 xs2:w-9
        xs3:h-10 xs3:w-10
        md:h-12 md:w-12
      "
            aria-hidden="true"
          />

          <h1
            className="
        font-bold max-w-full break-words

        xs:text-2xl xs2:text-3xl xs3:text-4xl
        md:text-5xl
        xs:text-left  md:text-center

        leading-tight
      "
          >
            WCAG Color Contrast Checker
          </h1>
        </div>

        <p
          className="
      text-muted-foreground mb-6 max-w-3xl mx-auto leading-relaxed

      xs:text-sm xs2:text-base xs3:text-lg md:text-xl
      xs:text-left md:text-center
    "
        >
          Enter two hex codes to test a colour pair against WCAG 2.2 AA and AAA
          contrast ratios, with an experimental APCA estimate for additional
          design context.
        </p>

        {/* WCAG Version + Text Size */}
        <div
          className="
      flex gap-4 mb-8 min-w-0

      xs:flex-col xs:items-start xs:gap-3 xs:w-full

      md:!flex-row md:justify-center
    "
        >
          {/* Contrast method block */}
          <div className="flex items-center space-x-3 justify-start min-w-0 w-full xs3:w-auto">
            <Label
              htmlFor="wcag-version"
              className="text-sm font-medium whitespace-nowrap"
            >
              Contrast method:
            </Label>

            {/* These were <Badge onClick> divs: no role, no keyboard access, no state. */}
            <div
              role="group"
              aria-label="Contrast method"
              className="flex items-center space-x-2 flex-wrap min-w-0"
            >
              <button
                type="button"
                aria-pressed={contrastMethod === "wcag22"}
                aria-label="WCAG 2.2"
                onClick={() => setContrastMethod("wcag22")}
                className={cn(
                  badgeVariants({
                    variant: contrastMethod === "wcag22" ? "default" : "secondary",
                  }),
                  "min-h-[24px] min-w-[24px] justify-center cursor-pointer shrink-0"
                )}
              >
                2.2
              </button>

              <div className="shrink-0">
                <Switch
                  id="wcag-version"
                  aria-label="Contrast method: use APCA instead of WCAG 2.2"
                  checked={contrastMethod === "apca"}
                  onCheckedChange={(checked) =>
                    setContrastMethod(checked ? "apca" : "wcag22")
                  }
                />
              </div>

              <button
                type="button"
                aria-pressed={contrastMethod === "apca"}
                onClick={() => setContrastMethod("apca")}
                className={cn(
                  badgeVariants({
                    variant: contrastMethod === "apca" ? "default" : "secondary",
                  }),
                  "min-h-[24px] min-w-[24px] justify-center cursor-pointer shrink-0"
                )}
              >
                APCA <Zap className="h-3 w-3 ml-1" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Text Size block */}
          <div className="flex items-center space-x-3 justify-start min-w-0 w-full xs3:w-auto">
            <Label
              htmlFor="text-size"
              className="text-sm font-medium whitespace-nowrap"
            >
              Text Size:
            </Label>

            <div
              role="group"
              aria-label="Text size"
              className="flex items-center space-x-2 flex-wrap min-w-0"
            >
              <button
                type="button"
                aria-pressed={textSize === "normal"}
                aria-label="Normal text"
                onClick={() => setTextSize("normal")}
                className={cn(
                  badgeVariants({
                    variant: textSize === "normal" ? "default" : "secondary",
                  }),
                  "min-h-[24px] min-w-[24px] justify-center cursor-pointer shrink-0"
                )}
              >
                Normal
              </button>

              <div className="shrink-0">
                <Switch
                  id="text-size"
                  aria-label="Text size: large text"
                  checked={textSize === "large"}
                  onCheckedChange={(checked) =>
                    setTextSize(checked ? "large" : "normal")
                  }
                />
              </div>

              <button
                type="button"
                aria-pressed={textSize === "large"}
                aria-label="Large text"
                onClick={() => setTextSize("large")}
                className={cn(
                  badgeVariants({
                    variant: textSize === "large" ? "default" : "secondary",
                  }),
                  "min-h-[24px] min-w-[24px] justify-center cursor-pointer shrink-0"
                )}
              >
                Large
              </button>
            </div>
          </div>
        </div>
      </div>

      <h2 className="sr-only">Contrast testing workspace</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {/* Color Picker */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Color Picker</CardTitle>
              <CardDescription>
                Type or paste a color, or adjust it with the RGB sliders.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="hex">
                <TabsList className="mb-4">
                  <TabsTrigger value="hex" className="text-slate-700 dark:text-slate-200">Hex Values</TabsTrigger>
                  <TabsTrigger value="rgb" className="text-slate-700 dark:text-slate-200">RGB Sliders</TabsTrigger>
                </TabsList>

                <TabsContent value="hex" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="foreground-hex">Foreground Color</Label>
                      <div className="flex">
                        <input
                          type="color"
                          aria-label="Choose foreground color"
                          value={fgField.hex}
                          onChange={(e) => setForeground(e.target.value)}
                          className="h-10 w-10 rounded-l-md border cursor-pointer"
                        />
                        <Input
                          id="foreground-hex"
                          value={fgField.text}
                          onChange={(e) => {
                            const value = e.target.value;
                            setFgField((previous) => typedField(previous, value));
                          }}
                          onBlur={() => setFgField(tidyField)}
                          aria-invalid={fgField.status === "invalid" || undefined}
                          aria-describedby={
                            fgNote
                              ? "color-format-hint foreground-hex-note"
                              : "color-format-hint"
                          }
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          className="rounded-l-none font-mono"
                          placeholder="#000000"
                        />
                      </div>
                      {fgNote && (
                        <p
                          id="foreground-hex-note"
                          className={cn(
                            "text-sm",
                            fgNote.tone === "error"
                              ? "text-destructive"
                              : "text-muted-foreground"
                          )}
                        >
                          {fgNote.text}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="background-hex">Background Color</Label>
                      <div className="flex">
                        <input
                          type="color"
                          aria-label="Choose background color"
                          value={background}
                          onChange={(e) => setBackground(e.target.value)}
                          className="h-10 w-10 rounded-l-md border cursor-pointer"
                        />
                        <Input
                          id="background-hex"
                          value={bgField.text}
                          onChange={(e) => {
                            const value = e.target.value;
                            setBgField((previous) => typedField(previous, value));
                          }}
                          onBlur={() => setBgField(tidyField)}
                          aria-invalid={bgField.status === "invalid" || undefined}
                          aria-describedby={
                            bgNote
                              ? "color-format-hint background-hex-note"
                              : "color-format-hint"
                          }
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          className="rounded-l-none font-mono"
                          placeholder="#ffffff"
                        />
                      </div>
                      {bgNote && (
                        <p
                          id="background-hex-note"
                          className={cn(
                            "text-sm",
                            bgNote.tone === "error"
                              ? "text-destructive"
                              : "text-muted-foreground"
                          )}
                        >
                          {bgNote.text}
                        </p>
                      )}
                    </div>
                  </div>
                  <p
                    id="color-format-hint"
                    className="text-sm text-muted-foreground"
                  >
                    Accepts hex with or without the # (1a73e8, #fff), rgb()
                    and hsl().
                  </p>
                </TabsContent>

                <TabsContent value="rgb" className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="font-medium">Foreground Color</h3>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <Label htmlFor="foreground-r">
                            Red ({foregroundRGB.r})
                          </Label>
                        </div>
                        <Slider
                          id="foreground-r"
                          min={0}
                          max={255}
                          step={1}
                          value={[foregroundRGB.r]}
                          onValueChange={(value) => {
                            const newRGB = { ...foregroundRGB, r: value[0] };
                            updateForegroundFromRGB(newRGB);
                          }}
                          className="[&_[role=slider]]:bg-red-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <Label htmlFor="foreground-g">
                            Green ({foregroundRGB.g})
                          </Label>
                        </div>
                        <Slider
                          id="foreground-g"
                          min={0}
                          max={255}
                          step={1}
                          value={[foregroundRGB.g]}
                          onValueChange={(value) => {
                            const newRGB = { ...foregroundRGB, g: value[0] };
                            updateForegroundFromRGB(newRGB);
                          }}
                          className="[&_[role=slider]]:bg-green-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <Label htmlFor="foreground-b">
                            Blue ({foregroundRGB.b})
                          </Label>
                        </div>
                        <Slider
                          id="foreground-b"
                          min={0}
                          max={255}
                          step={1}
                          value={[foregroundRGB.b]}
                          onValueChange={(value) => {
                            const newRGB = { ...foregroundRGB, b: value[0] };
                            updateForegroundFromRGB(newRGB);
                          }}
                          className="[&_[role=slider]]:bg-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-medium">Background Color</h3>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <Label htmlFor="background-r">
                            Red ({backgroundRGB.r})
                          </Label>
                        </div>
                        <Slider
                          id="background-r"
                          min={0}
                          max={255}
                          step={1}
                          value={[backgroundRGB.r]}
                          onValueChange={(value) => {
                            const newRGB = { ...backgroundRGB, r: value[0] };
                            updateBackgroundFromRGB(newRGB);
                          }}
                          className="[&_[role=slider]]:bg-red-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <Label htmlFor="background-g">
                            Green ({backgroundRGB.g})
                          </Label>
                        </div>
                        <Slider
                          id="background-g"
                          min={0}
                          max={255}
                          step={1}
                          value={[backgroundRGB.g]}
                          onValueChange={(value) => {
                            const newRGB = { ...backgroundRGB, g: value[0] };
                            updateBackgroundFromRGB(newRGB);
                          }}
                          className="[&_[role=slider]]:bg-green-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <Label htmlFor="background-b">
                            Blue ({backgroundRGB.b})
                          </Label>
                        </div>
                        <Slider
                          id="background-b"
                          min={0}
                          max={255}
                          step={1}
                          value={[backgroundRGB.b]}
                          onValueChange={(value) => {
                            const newRGB = { ...backgroundRGB, b: value[0] };
                            updateBackgroundFromRGB(newRGB);
                          }}
                          className="[&_[role=slider]]:bg-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div
                className="
    flex justify-between mt-6

    flex-col items-start gap-3

    md:!flex-row md:justify-between md:items-center
  "
              >
                {/* TIP TEXT */}
                <div
                  className="
      text-sm text-muted-foreground
      text-left
    "
                >
                  Tip: Use the color pickers for precise selection
                </div>

                {/* BUTTON ROW */}
                <div
                  className="
      flex gap-2
      flex-wrap w-full justify-start

      md:!flex-nowrap md:w-auto md:justify-end
    "
                >
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={generateAccessibleColors}
                  >
                    <Palette className="h-4 w-4 mr-2" />
                    Accessible Colors
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={generateRandomColors}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Random
                  </Button>

                  <Button variant="outline" size="sm" onClick={swapColors}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Swap
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Live Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Live Preview
              </CardTitle>
              <CardDescription>
                See how your text looks with the selected colors in different
                contexts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="p-8 rounded-lg mb-6 transition-all duration-300 border"
                style={{ backgroundColor: background, color: foreground }}
              >
                <h2
                  className={`font-bold mb-3 ${textSize === "large" ? "text-3xl" : "text-xl"}`}
                >
                  Sample Heading
                </h2>
                <p
                  className={`mb-4 leading-relaxed ${textSize === "large" ? "text-lg" : "text-base"}`}
                >
                  This is an example of how your text will look with the
                  selected color combination. The text should be easily readable
                  for all users, including those with visual impairments.
                </p>
                <div className="flex gap-3 flex-wrap">
                  <Button
                    className="transition-all duration-300"
                    style={{
                      backgroundColor: foreground,
                      color: background,
                      borderColor: foreground,
                    }}
                    size={textSize === "large" ? "lg" : "default"}
                  >
                    Primary Button
                  </Button>
                  <Button
                    variant="outline"
                    className="transition-all duration-300"
                    style={{
                      borderColor: foreground,
                      color: foreground,
                      backgroundColor: background,
                    }}
                    size={textSize === "large" ? "lg" : "default"}
                  >
                    Secondary Button
                  </Button>
                </div>

                {/* Additional preview elements */}
                <div
                  className="mt-6 pt-4 border-t"
                  style={{ borderColor: foreground + "40" }}
                >
                  <p
                    className={`${textSize === "large" ? "text-base" : "text-sm"} opacity-80`}
                  >
                    Small text example for testing readability at different
                    sizes.
                  </p>
                  <a
                    href="#"
                    className="underline hover:no-underline"
                    style={{ color: foreground }}
                  >
                    Sample Link
                  </a>
                </div>
              </div>
              <div className="flex flex-col md:!flex-row items-start md:justify-between p-4 bg-muted/30 rounded-lg gap-3 md:gap-4">
                {/* Foreground Block */}
                <div className="flex items-center gap-3 w-full md:w-auto min-w-0">
                  <div
                    className="h-8 w-8 rounded-md border-2 border-muted-foreground/20 shadow-sm flex-shrink-0"
                    style={{ backgroundColor: foreground }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="font-mono font-medium text-sm text-slate-800 dark:text-slate-100 truncate">
                      {foreground}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      Foreground
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="w-full md:w-auto flex justify-start md:justify-center">
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={swapColors}
                      aria-label="Swap colors"
                      className="flex items-center justify-center"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={generateAccessibleColors}
                      aria-label="Generate accessible colors"
                      className="flex items-center justify-center"
                    >
                      <Palette className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Background block */}
                <div
                  className="flex items-center gap-3 w-full md:w-auto min-w-0
                  md:!flex-row-reverse"
                >
                  <div
                    className="h-8 w-8 rounded-md border-2 border-muted-foreground/20 shadow-sm flex-shrink-0"
                    style={{ backgroundColor: background }}
                    aria-hidden="true"
                  />

                  <div className="text-sm min-w-0">
                    <div className="font-mono font-medium text-sm text-slate-800 dark:text-slate-100 truncate">
                      {background}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      Background
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-4 w-4 xs:h-4 xs2:h-4 xs3:h-5 md:h-5 md:w-5" />

                <span
                  className="
      text-lg 
      xs:text-lg 
      xs2:text-lg
      xs3:text-xl
      md:text-2xl 
      font-semibold
    "
                >
                  Contrast Results
                </span>

                <Badge
                  variant="outline"
                  className="
        ml-auto 
        text-[10px] 
        xs:text-[10px]
        xs2:text-[11px]
        xs3:text-xs
        md:text-sm
        px-2 py-[2px]
      "
                >
                  {contrastMethod === "wcag22" ? "WCAG 2.2" : "Experimental"}
                </Badge>
              </CardTitle>

              <CardDescription
                className="
      text-xs 
      xs:text-xs 
      xs2:text-sm 
      xs3:text-sm 
      md:text-base
    "
              >
                {contrastMethod === "wcag22"
                  ? "WCAG 2.2 contrast ratio compliance information"
                  : "APCA estimate for design exploration; not a conformance result"}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="text-center mb-6">
                <div className="text-5xl font-bold mb-2">{measured}</div>
                <div className="text-sm text-muted-foreground">
                  {contrastMethod === "wcag22" ? "Contrast Ratio" : "APCA Estimate"}
                </div>
                {contrastMethod === "apca" && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Higher scores indicate better contrast
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <div
                      aria-hidden="true"
                      className={cn(
                        "h-3 w-3 rounded-full",
                        wcagAA ? "bg-green-500" : "bg-red-500"
                      )}
                    />
                    <span className="font-medium">
                      {contrastMethod === "wcag22" ? "AA Level" : "Primary target"} (
                      {textSize} text)
                    </span>
                  </div>
                  <Badge variant={wcagAA ? "default" : "destructive"}>
                    {metLabel(wcagAA)}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <div
                      aria-hidden="true"
                      className={cn(
                        "h-3 w-3 rounded-full",
                        wcagAAA ? "bg-green-500" : "bg-red-500"
                      )}
                    />
                    <span className="font-medium">
                      {contrastMethod === "wcag22" ? "AAA Level" : "Enhanced target"} (
                      {textSize} text)
                    </span>
                  </div>
                  <Badge variant={wcagAAA ? "default" : "destructive"}>
                    {metLabel(wcagAAA)}
                  </Badge>
                </div>

                {/* WCAG 1.4.11: the same pair used for an icon, an input border or a focus
                    ring needs 3:1, whatever the text size. APCA has no equivalent row. */}
                {contrastMethod === "wcag22" && (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/30">
                    <div className="flex items-start gap-2">
                      <div
                        aria-hidden="true"
                        className={cn(
                          "mt-1.5 h-3 w-3 shrink-0 rounded-full",
                          wcag.nonText ? "bg-green-500" : "bg-red-500"
                        )}
                      />
                      <span>
                        <span className="block font-medium">
                          Non-text contrast (1.4.11)
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          Icons, input borders and focus indicators
                        </span>
                      </span>
                    </div>
                    <Badge
                      variant={wcag.nonText ? "default" : "destructive"}
                      className="shrink-0"
                    >
                      {metLabel(wcag.nonText)}
                    </Badge>
                  </div>
                )}

                {/* Thresholds info */}
                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                    {contrastMethod === "wcag22"
                      ? "WCAG 2.2 Requirements"
                      : "Experimental APCA Targets"}
                  </h4>
                  <div className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                    {contrastMethod === "wcag22" ? (
                      <>
                        <div>
                          • AA Level: {WCAG_TARGETS.aa[textSize]}:1 minimum
                        </div>
                        <div>
                          • AAA Level: {WCAG_TARGETS.aaa[textSize]}:1 minimum
                        </div>
                        <div>
                          • Non-text contrast: {WCAG_TARGETS.nonText}:1 minimum
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          • Primary target: {APCA_TARGETS.primary[textSize]}Lc
                          minimum
                        </div>
                        <div>
                          • Enhanced target: {APCA_TARGETS.enhanced[textSize]}Lc
                          minimum
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                onClick={copyColorCombination}
              >
                {copied ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy Results
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>

          {/* Color Recommendations */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Smart Color Recommendations
                {!wcagAA && (
                  <Badge variant="destructive" className="ml-auto">
                    Improvement Needed
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {!wcagAA
                  ? "Your current combination misses its target. Each suggestion keeps your hue where it can and is re-measured before it is listed."
                  : "Explore different color schemes while maintaining accessibility."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* The toggle stays mounted. It used to unmount when pressed, which dropped
                  keyboard focus to the top of the document. */}
              <Button
                ref={recommendationsToggleRef}
                variant="outline"
                aria-expanded={recommendationsOpen}
                aria-controls="contrast-recommendations"
                onClick={() => setShowRecommendations(!recommendationsOpen)}
                className="w-full h-auto whitespace-normal justify-between py-2 px-3 text-left"
              >
                <span className="flex items-center">
                  <Palette className="h-4 w-4 mr-2 flex-shrink-0" />
                  Suggested color pairs
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 flex-shrink-0 transition-transform",
                    recommendationsOpen && "rotate-180"
                  )}
                />
              </Button>

              {/* Recommendations Grid */}
              <div
                id="contrast-recommendations"
                hidden={!recommendationsOpen}
                className="mt-4 space-y-4"
              >
                {recommendationsOpen &&
                  RECOMMENDATION_GROUPS.map((group) => {
                    const recs = recommendations.filter(
                      (rec) => rec.group === group.id
                    );
                    if (recs.length === 0) return null;

                    return (
                      <div key={group.id} className="space-y-2">
                        <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn("h-2 w-2 rounded-full", group.dot)}
                          />
                          {group.heading}
                        </h4>

                        <ul className="space-y-2">
                          {recs.map((rec) => {
                            const level =
                              contrastMethod === "wcag22"
                                ? rec.meetsEnhanced
                                  ? "AAA"
                                  : "AA"
                                : rec.meetsEnhanced
                                  ? "Enhanced target"
                                  : "Primary target";

                            // One real button per row. Its name is its own text, for
                            // example "Apply #595959 on #ffffff, 7.00:1, gray text at the
                            // 7:1 limit, AAA", so what is seen is what is announced.
                            return (
                              <li key={rec.id}>
                                <button
                                  type="button"
                                  onClick={() => applyRecommendation(rec)}
                                  className="flex w-full flex-wrap items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md border text-xs font-bold"
                                    style={{
                                      backgroundColor: rec.bg,
                                      color: rec.fg,
                                    }}
                                  >
                                    Aa
                                  </span>

                                  <span className="min-w-0 flex-1">
                                    <span className="block font-mono text-sm font-medium break-words">
                                      <span className="sr-only">Apply </span>
                                      {rec.fg} on {rec.bg}
                                      <span className="sr-only">, </span>
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                      {formatMeasured(rec.metric, rec.value)},{" "}
                                      {lowerFirst(rec.title)}
                                      <span className="sr-only">, </span>
                                    </span>
                                  </span>

                                  <span
                                    className={cn(
                                      badgeVariants({
                                        variant: rec.meetsEnhanced
                                          ? "default"
                                          : "secondary",
                                      }),
                                      "flex-shrink-0 text-xs"
                                    )}
                                  >
                                    {level}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle>About Contrast Standards</CardTitle>
              <CardDescription>
                Understanding the normative WCAG 2.2 ratio and experimental APCA estimates.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm space-y-4">
              <div>
                <h3 className="font-bold mb-2 flex items-center gap-2">
                  <Badge variant="outline">WCAG 2.2</Badge>
                  Traditional Contrast Ratio
                </h3>
                <p className="mb-3">
                  WCAG 2.2 uses the traditional contrast ratio formula based on
                  relative luminance. This method has been the standard for web
                  accessibility compliance.
                </p>
                <ul className="space-y-1 list-disc pl-5">
                  <li>
                    <strong>AA Level:</strong> 4.5:1 (normal), 3:1 (large text)
                  </li>
                  <li>
                    <strong>AAA Level:</strong> 7:1 (normal), 4.5:1 (large text)
                  </li>
                  <li>
                    <strong>Large Text:</strong> 18pt+ or 14pt+ bold
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-bold mb-2 flex items-center gap-2">
                  <Badge variant="outline">Experimental</Badge>
                  <Zap className="h-4 w-4" />
                  APCA (Advanced)
                </h3>
                <p className="mb-3">
                  APCA (Advanced Perceptual Contrast Algorithm) offers another
                  way to explore perceived contrast. This tool provides an
                  estimate for design comparison, not a WCAG conformance result.
                </p>
                <ul className="space-y-1 list-disc pl-5">
                  <li>
                    <strong>Primary target:</strong> 60Lc (normal), 45Lc (large
                    text)
                  </li>
                  <li>
                    <strong>Enhanced target:</strong> 75Lc (normal), 60Lc (large
                    text)
                  </li>
                  <li>
                    <strong>Improved accuracy</strong> for different color
                    combinations
                  </li>
                </ul>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <p className="text-amber-800 dark:text-amber-200">
                  <strong>Important:</strong> Use WCAG 2.2 for current
                  conformance decisions. WCAG 3 remains an incomplete draft and
                  its final requirements may differ.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
