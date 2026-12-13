"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Code,
  Copy,
  Download,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  Zap,
  Eye,
  Hand,
  Layers,
  Keyboard,
  FileCode,
  Braces,
  ChevronDown,
  ExternalLink,
  Star,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  hasUnlimitedAccess,
  getUnlimitedAccessRemainingTime,
  formatRemainingTime,
} from "@/lib/unlimited-access";
import { useUser } from "@clerk/nextjs";
import { useCredits } from "@/hooks/use-credits";
import { cn } from "@/lib/utils";
import { AI_TOOL_LIMITS, IDEMPOTENCY_HEADER } from "@/lib/tools/ai-tool-limits";
import {
  newIdempotencyKey,
  readApiReply,
  signInUrlFor,
} from "@/lib/tools/client-fetch";
import { createSseJsonParser } from "@/lib/tools/sse-json-parser";

const TOOL_PATH = "/tools/accessibility-code-generator";

/** What the streaming route sends, one JSON object per event. */
type GenerationStreamEvent =
  | { type: "status"; message: string; phase?: string }
  | { type: "partial"; content: string }
  | { type: "complete"; result: ApiResponse }
  | { type: "error"; error: string; code?: string };

/**
 * Types describing the AI / backend output
 * This is defensive and maps to the strict JSON schema your backend enforces.
 */
type DetailedAnalysis = {
  code_breakdown: string;
  accessibility_context: string;
  real_world_example: string;
};

type ImplementationExamples = {
  basic_usage: string;
  advanced_usage: string;
  full_integration: string;
};

type ApiResponse = {
  code?: string; // generic code field
  detailed_code_analysis?: DetailedAnalysis;
  implementation_examples?: ImplementationExamples;
  implementation_summary?: string[];
  accessibility_features?: string[];
  wcag_compliances?: string[];
  testing_guide?: string[];
  best_practices?: string[];
  common_mistakes_to_avoid?: string[];
  enhancement_suggestions?: string[];
  creditsUsed?: number;
  remainingCredits?: number;
};

/**
 * UI mapping shape used by the component
 */
type GeneratedCode = {
  code: string;
  examples: ImplementationExamples;
  detailedAnalysis: DetailedAnalysis;
  accessibility: {
    features: string[];
    wcagCompliance: string[];
    testing: string[];
    common_mistakes_to_avoid: string[];
    enhancement_suggestions: string[];
    implementation: string[];
    bestPractices: string[];
  };
  creditsUsed?: number;
  remainingCredits?: number;
};

/**
 * Static pickers for the UI
 */
const componentTypes = [
  {
    value: "button",
    label: "Button",
    description: "Interactive button with focus states",
  },
  {
    value: "form",
    label: "Form",
    description: "Accessible form with validation",
  },
  {
    value: "modal",
    label: "Modal/Dialog",
    description: "Accessible modal with focus management",
  },
  {
    value: "navigation",
    label: "Navigation",
    description: "Accessible navigation menu",
  },
  {
    value: "tabs",
    label: "Tabs",
    description: "Tab interface with keyboard navigation",
  },
  {
    value: "carousel",
    label: "Carousel",
    description: "Image carousel with controls",
  },
  {
    value: "accordion",
    label: "Accordion",
    description: "Expandable/collapsible content sections",
  },
  {
    value: "dropdown",
    label: "Dropdown Menu",
    description: "Accessible dropdown with keyboard navigation",
  },
  {
    value: "tooltip",
    label: "Tooltip",
    description: "Accessible tooltip with focus management",
  },
  {
    value: "datatable",
    label: "Data Table",
    description: "Sortable, filterable accessible table",
  },
  {
    value: "skiplinks",
    label: "Skip Links",
    description: "Skip navigation for keyboard users",
  },
  {
    value: "breadcrumb",
    label: "Breadcrumb",
    description: "Accessible breadcrumb navigation",
  },
  {
    value: "search",
    label: "Search",
    description: "Search component with live results",
  },
  {
    value: "pagination",
    label: "Pagination",
    description: "Accessible page navigation",
  },
  {
    value: "alert",
    label: "Alert/Notification",
    description: "Live region announcements",
  },
  {
    value: "toggle",
    label: "Toggle Switch",
    description: "Accessible on/off switch",
  },
  {
    value: "progressbar",
    label: "Progress Bar",
    description: "Progress indicator with ARIA",
  },
  {
    value: "combobox",
    label: "Combobox/Autocomplete",
    description: "Searchable dropdown with suggestions",
  },
];

const frameworks = [
  { value: "html", label: "HTML/CSS", icon: "🌐" },
  { value: "react", label: "React", icon: "⚛️" },
  { value: "react-typescript", label: "React + TypeScript", icon: "📘" },
  { value: "vue", label: "Vue.js", icon: "💚" },
  { value: "vue-typescript", label: "Vue 3 + TypeScript", icon: "📗" },
  { value: "angular", label: "Angular", icon: "🅰️" },
  { value: "svelte", label: "Svelte", icon: "🔥" },
  { value: "nextjs", label: "Next.js App Router", icon: "▲" },
  { value: "tailwind", label: "Tailwind CSS", icon: "🌊" },
  { value: "shadcn", label: "shadcn/ui", icon: "🎨" },
];

const wcagVersions = [
  { value: "2.0", label: "WCAG 2.0" },
  { value: "2.1", label: "WCAG 2.1" },
  { value: "2.2", label: "WCAG 2.2 (Latest)" },
];

const complianceLevels = [
  { value: "A", label: "Level A (Minimum)", description: "Essential accessibility requirements" },
  { value: "AA", label: "Level AA (Standard)", description: "Recommended for most websites" },
  { value: "AAA", label: "Level AAA (Enhanced)", description: "Highest level of accessibility" },
];

/**
 * Render the AI-powered Accessibility Code Generator UI and manage its state and interactions.
 *
 * This component provides a form for selecting a component type and framework, entering a description and optional
 * custom requirements, and generating WCAG 2.2–aware component code via a backend AI service. It handles:
 * - local form and UI state (inputs, loading, errors, generated output),
 * - unlimited-access checks and remaining-time updates,
 * - sending generation requests and mapping backend responses into UI-friendly structures,
 * - copying and downloading generated code,
 * - and rendering the full set of results (generated code, analysis, examples, accessibility summaries, and credits).
 *
 * @returns The JSX element for the accessibility code generator interface.
 */
export default function AccessibilityCodeGenerator() {
  const { isLoaded, isSignedIn } = useUser();
  const { refreshCredits } = useCredits();

  // Form state
  const [componentType, setComponentType] = useState<string>("");
  const [framework, setFramework] = useState<string>("");
  const [wcagVersion, setWcagVersion] = useState<string>("2.2");
  const [complianceLevel, setComplianceLevel] = useState<string>("AA");
  const [description, setDescription] = useState<string>("");
  const [customRequirements, setCustomRequirements] = useState<string>("");

  // UI / result state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<GeneratedCode | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  // The route's reason for a refusal (INSUFFICIENT_CREDITS, SIGN_IN_REQUIRED...), which picks the next step offered.
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [copiedTab, setCopiedTab] = useState<string | null>(null);
  const [unlimitedAccess, setUnlimitedAccess] = useState(false);
  const [remainingTime, setRemainingTime] = useState(0);

  // This tool has no guest allowance: the routes refuse anyone who is not signed in. Saying so
  // before the form is filled in beats refusing after it.
  const needsAccount = isLoaded && !isSignedIn && !unlimitedAccess;

  // Collapsible section states
  const [codeOpen, setCodeOpen] = useState(true);
  const [analysisOpen, setAnalysisOpen] = useState(true);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [mistakesOpen, setMistakesOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // Streaming state
  const [generationPhase, setGenerationPhase] = useState<string>("");
  const [streamedContent, setStreamedContent] = useState<string>("");
  const [useStreaming, setUseStreaming] = useState(true);

  // Check for unlimited access
  useEffect(() => {
    const checkUnlimitedAccess = () => {
      const hasAccess = hasUnlimitedAccess();
      setUnlimitedAccess(hasAccess);
      if (hasAccess) {
        setRemainingTime(getUnlimitedAccessRemainingTime());
      }
    };

    checkUnlimitedAccess();
    // Check every minute for expiration
    const interval = setInterval(checkUnlimitedAccess, 60000);

    return () => clearInterval(interval);
  }, []);

  /**
   * Helper: copy to clipboard with visual feedback
   */
  const copyCode = (code: string, tab: string) => {
    navigator.clipboard.writeText(code);
    setCopiedTab(tab);
    setTimeout(() => setCopiedTab(null), 2000);
  };

  /**
   * Helper: download text as a file
   */
  const downloadCode = (code: string, filename: string) => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  /**
   * Map the backend AI JSON GeneratedCode.
   * recovery JSON may be returned by the server (empty fields),
   * and model output may use either generic "code" or framework-specific keys.
   */
  function mapAiResponseToUi(parsed: ApiResponse): GeneratedCode {
    const examples = parsed.implementation_examples ?? {
      basic_usage: "",
      advanced_usage: "",
      full_integration: "",
    };

    const detailedAnalysis = parsed.detailed_code_analysis ?? {
      code_breakdown: "",
      accessibility_context: "",
      real_world_example: "",
    };

    return {
      code: parsed.code ?? "",
      examples,
      detailedAnalysis,
      accessibility: {
        features: parsed.accessibility_features ?? [],
        wcagCompliance: parsed.wcag_compliances ?? [],
        testing: parsed.testing_guide ?? [],
        common_mistakes_to_avoid: parsed.common_mistakes_to_avoid ?? [],
        enhancement_suggestions: parsed.enhancement_suggestions ?? [],
        implementation: parsed.implementation_summary ?? [],
        bestPractices: parsed.best_practices ?? [],
      },
      creditsUsed: parsed.creditsUsed,
      remainingCredits: parsed.remainingCredits,
    };
  }

  /** The request both routes accept. One idempotency key per press of the button. */
  function buildRequest() {
    return {
      headers: {
        "Content-Type": "application/json",
        [IDEMPOTENCY_HEADER]: newIdempotencyKey(),
      },
      body: JSON.stringify({
        componentType,
        framework,
        wcagVersion,
        complianceLevel,
        componentDescription: description,
        customRequirement: customRequirements || undefined,
        unlimitedAccess: unlimitedAccess,
      }),
    };
  }

  /** Shows a refusal or failure, with the reason code that picks the next step offered. */
  function showFailure(message: string, code: string | null) {
    setError(message);
    setErrorCode(code);
  }

  function showGenerated(parsed: ApiResponse) {
    setGeneratedCode(mapAiResponseToUi(parsed));
    setGenerationPhase("");
    refreshCredits();
  }

  /**
   * Call backend API and handle the AI JSON response.
   */
  async function generateCode() {
    setError(null);
    setErrorCode(null);
    setGeneratedCode(null);

    if (!componentType || !framework || !description) {
      setError(
        "Please select a component type, framework and provide a description."
      );
      return;
    }

    setIsGenerating(true);

    try {
      const res = await fetch("/api/accessibility-code-generator", {
        method: "POST",
        ...buildRequest(),
      });

      // The reply is read as text first: an error page from the platform is not JSON.
      const reply = await readApiReply<ApiResponse>(
        res,
        "Failed to generate code. Please try again."
      );
      if (!reply.ok || !reply.data) {
        showFailure(
          reply.error ?? "Failed to generate code. Please try again.",
          reply.code
        );
        return;
      }

      showGenerated(reply.data);
    } catch (err) {
      console.error("Generation failed:", err);
      showFailure(
        "We could not reach the code generator. Check your connection and try again.",
        null
      );
    } finally {
      setIsGenerating(false);
    }
  }

  /**
   * Call streaming backend API with real-time progress updates.
   */
  async function generateCodeStreaming() {
    setError(null);
    setErrorCode(null);
    setGeneratedCode(null);
    setStreamedContent("");
    setGenerationPhase("");

    if (!componentType || !framework || !description) {
      setError(
        "Please select a component type, framework and provide a description."
      );
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch("/api/accessibility-code-generator-stream", {
        method: "POST",
        ...buildRequest(),
      });

      if (!response.ok) {
        // Not signed in, out of credits, input too long, too many requests: a JSON refusal, or an
        // error page from the platform. Either way it becomes one plain sentence.
        const reply = await readApiReply(
          response,
          "The generation could not be started. Please try again."
        );
        showFailure(
          reply.error ?? "The generation could not be started. Please try again.",
          reply.code
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response stream available");
      }

      // Events are parsed only once whole: a network chunk can end in the middle of one.
      const parser = createSseJsonParser<GenerationStreamEvent>();
      let answered = false;
      const handleEvent = (event: GenerationStreamEvent) => {
        if (event.type === "status") {
          setGenerationPhase(event.message);
        } else if (event.type === "partial") {
          setStreamedContent((prev) => prev + event.content);
        } else if (event.type === "complete") {
          answered = true;
          showGenerated(event.result);
        } else if (event.type === "error") {
          answered = true;
          showFailure(event.error, event.code ?? null);
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const event of parser.push(value)) handleEvent(event);
      }
      for (const event of parser.flush()) handleEvent(event);

      if (!answered) {
        showFailure(
          "The connection closed before the code arrived. Please try again.",
          null
        );
      }
    } catch (err) {
      console.error("Streaming generation failed:", err);
      showFailure(
        "The connection to the code generator was lost. Please try again.",
        null
      );
    } finally {
      setIsGenerating(false);
      setGenerationPhase("");
    }
  }

  /**
   * Main generation handler - uses streaming or regular based on preference
   */
  function handleGenerate() {
    // The button is aria-disabled for guests, which still lets it be pressed. Nothing is sent.
    if (needsAccount) return;
    if (useStreaming) {
      generateCodeStreaming();
    } else {
      generateCode();
    }
  }

  // What a screen reader hears while the code is written and when it is ready. The streamed
  // preview itself is left out: it changes several times a second.
  const liveMessage = isGenerating
    ? generationPhase || "Generating..."
    : generatedCode
      ? "The component is ready. The code and its review notes are below the form."
      : "";

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <h2 className="sr-only">Accessible code generation workspace</h2>
      {/* Unlimited Access Banner */}
      {unlimitedAccess && (
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 px-4 shadow-lg mb-8 rounded-lg overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <Zap className="h-5 w-5 animate-pulse" />
                <span className="font-bold">UNLIMITED ACCESS ACTIVE</span>
              </div>
              <Badge
                variant="secondary"
                className="bg-white/20 text-white border-white/30"
              >
                Premium
              </Badge>
            </div>
            <div className="flex items-center space-x-4 text-sm">
              <span className="hidden sm:inline">
                Expires in: {formatRemainingTime(remainingTime)}
              </span>
              <Link href="/unlimitedaccess">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:text-green-600 hover:bg-white/20"
                >
                  Manage Access
                </Button>
              </Link>
            </div>
          </div>
          <div className="mt-1 text-green-100 text-sm text-center sm:text-left">
            🚀 Unlimited AI analyses • No usage limits • Priority processing
          </div>
        </div>
      )}

      {/* Controls card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            AI Code Generator
          </CardTitle>
          <CardDescription>
            Generate accessibility-oriented component drafts with AI assistance
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Progress and the outcome, for people who cannot see the streamed preview. Always in
              the page, so that a change to its text is announced. Errors are announced by the alert. */}
          <div role="status" aria-live="polite" className="sr-only">
            {liveMessage}
          </div>

          {needsAccount && (
            <div
              id="code-generator-account-note"
              className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-slate-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-slate-100"
            >
              <p className="font-semibold">This tool needs a free account</p>
              <p className="mt-1">
                There are no guest tries for the code generator.{" "}
                <Link
                  href={signInUrlFor(TOOL_PATH)}
                  className="font-medium underline underline-offset-2"
                >
                  Sign in
                </Link>{" "}
                or{" "}
                <Link
                  href={`/sign-up?redirect_url=${encodeURIComponent(TOOL_PATH)}`}
                  className="font-medium underline underline-offset-2"
                >
                  create an account
                </Link>{" "}
                and you will come straight back to this page. New accounts
                start with 100 free credits, and each generation costs 2.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="component-type">Component Type</Label>
              <Select value={componentType} onValueChange={setComponentType}>
                <SelectTrigger className="bg-background" aria-label="Component type">
                  <SelectValue placeholder="Select component type" />
                </SelectTrigger>
                <SelectContent className="bg-background border">
                  {componentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-sm text-muted-foreground">
                          {type.description}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="framework">Framework</Label>
              <Select value={framework} onValueChange={setFramework}>
                <SelectTrigger className="bg-background" aria-label="Framework">
                  <SelectValue placeholder="Select framework" />
                </SelectTrigger>
                <SelectContent className="bg-background border">
                  {frameworks.map((fw) => (
                    <SelectItem key={fw.value} value={fw.value}>
                      <div className="flex items-center gap-2">
                        <span>{fw.icon}</span>
                        <span>{fw.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="wcag-version">WCAG Version</Label>
              <Select value={wcagVersion} onValueChange={setWcagVersion}>
                <SelectTrigger className="bg-background" aria-label="WCAG version">
                  <SelectValue placeholder="Select WCAG version" />
                </SelectTrigger>
                <SelectContent className="bg-background border">
                  {wcagVersions.map((version) => (
                    <SelectItem key={version.value} value={version.value}>
                      {version.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="compliance-level">Compliance Level</Label>
              <Select value={complianceLevel} onValueChange={setComplianceLevel}>
                <SelectTrigger className="bg-background" aria-label="Target conformance level">
                  <SelectValue placeholder="Select compliance level" />
                </SelectTrigger>
                <SelectContent className="bg-background border">
                  {complianceLevels.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      <div>
                        <div className="font-medium">{level.label}</div>
                        <div className="text-sm text-muted-foreground">
                          {level.description}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Component Description</Label>
            <Textarea
              id="description"
              placeholder="Describe the component functionality and requirements..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={AI_TOOL_LIMITS.description}
              aria-describedby="description-limit"
            />
            <p id="description-limit" className="text-sm text-muted-foreground">
              Up to {AI_TOOL_LIMITS.description.toLocaleString("en-US")}{" "}
              characters.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="requirements">Custom Requirements (Optional)</Label>
            <Textarea
              id="requirements"
              placeholder="Any specific accessibility requirements, styling needs, or functionality..."
              value={customRequirements}
              onChange={(e) => setCustomRequirements(e.target.value)}
              rows={2}
              maxLength={AI_TOOL_LIMITS.description}
              aria-describedby="requirements-limit"
            />
            <p id="requirements-limit" className="text-sm text-muted-foreground">
              Up to {AI_TOOL_LIMITS.description.toLocaleString("en-US")}{" "}
              characters.
            </p>
          </div>

          {error && (
            <Alert>
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>
                {error}
                {errorCode === "INSUFFICIENT_CREDITS" && (
                  <div className="mt-3">
                    <Button asChild variant="outline" size="sm">
                      <Link href="/pricing">Buy credits</Link>
                    </Button>
                  </div>
                )}
                {errorCode === "SIGN_IN_REQUIRED" && (
                  <div className="mt-3">
                    <Button asChild variant="outline" size="sm">
                      <Link href={signInUrlFor(TOOL_PATH)}>Sign in</Link>
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {!unlimitedAccess && (
            <Alert>
              <Lightbulb className="h-4 w-4" />
              <AlertDescription>
                <strong>Credits Required:</strong> This comprehensive AI-powered
                code generation uses <strong>2 credits</strong> and provides
                detailed accessible components with explanations, examples, and
                implementation guides.
              </AlertDescription>
            </Alert>
          )}

          {/* For a guest the button stays focusable and is marked aria-disabled, with the account
              note as its description, so a screen reader user who lands on it hears why it does
              nothing. A native disabled button would be skipped and explain nothing. */}
          <Button
            onClick={handleGenerate}
            disabled={
              !needsAccount &&
              (!componentType || !framework || !description || isGenerating)
            }
            aria-disabled={needsAccount ? true : undefined}
            aria-describedby={
              needsAccount ? "code-generator-account-note" : undefined
            }
            className={cn(
              "w-full",
              needsAccount && "cursor-not-allowed opacity-60"
            )}
          >
            {isGenerating ? (
              <>
                <span className="md:hidden">
                  {generationPhase || "Generating..."}
                </span>
                <span className="hidden md:inline">
                  {generationPhase || "Generating Comprehensive Code..."}
                </span>
              </>
            ) : (
              <>
                <span className="md:hidden">Generate</span>
                <span className="hidden md:inline">
                  Generate Detailed Accessible Code (
                  {unlimitedAccess ? "Unlimited" : "2 Credits"})
                </span>
              </>
            )}
            {!unlimitedAccess && (
              <Badge variant="secondary" className="ml-2">
                2 Credits
              </Badge>
            )}
          </Button>

          {/* Streaming preview during generation */}
          {isGenerating && streamedContent && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="animate-pulse h-2 w-2 bg-blue-500 rounded-full" />
                <span className="text-sm font-medium text-muted-foreground">
                  {generationPhase || "Generating..."}
                </span>
              </div>
              <pre tabIndex={0} className="text-xs overflow-x-auto max-h-[200px] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <code>{streamedContent.slice(-500)}</code>
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Output: only render when we have generatedCode */}
      {generatedCode && (
        <div className="space-y-6">
          {/* Quick Actions Toolbar */}
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
            <CardContent className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-blue-600" />
                  <span className="font-medium text-blue-900 dark:text-blue-100">
                    Quick Actions
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyCode(generatedCode.code, "main")}
                    className="bg-white dark:bg-background"
                  >
                    {copiedTab === "main" ? (
                      <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4 mr-2" />
                    )}
                    {copiedTab === "main" ? "Copied!" : "Copy Code"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadCode(
                        generatedCode.code,
                        `${componentType || "component"}.${
                          framework.includes("typescript") ? "tsx" :
                          framework === "vue" || framework === "vue-typescript" ? "vue" :
                          framework === "svelte" ? "svelte" :
                          framework === "html" || framework === "tailwind" ? "html" : "jsx"
                        }`
                      )
                    }
                    className="bg-white dark:bg-background"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const allCode = `// Main Component\n${generatedCode.code}\n\n// Basic Usage\n${generatedCode.examples.basic_usage}\n\n// Advanced Usage\n${generatedCode.examples.advanced_usage}`;
                      copyCode(allCode, "all");
                    }}
                    className="bg-white dark:bg-background"
                  >
                    {copiedTab === "all" ? (
                      <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                    ) : (
                      <Layers className="h-4 w-4 mr-2" />
                    )}
                    {copiedTab === "all" ? "Copied!" : "Copy All"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Generated Code Tabs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCode className="h-5 w-5" />
                Generated Accessible Code
              </CardTitle>
              <CardDescription>
                Component draft with accessibility notes and review targets
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="code" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="code">{framework}</TabsTrigger>
                </TabsList>

                <TabsContent value="code" className="space-y-4">
                  <div className="flex flex-col md:!flex-row items-start md:items-center justify-between gap-4 md:gap-0">
                    <h4 className="font-semibold">{framework} Component</h4>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyCode(generatedCode.code, framework)}
                      >
                        {copiedTab ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        {copiedTab ? "Copied!" : "Copy"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          downloadCode(
                            generatedCode.code,
                            `${componentType || "component"}.jsx`
                          )
                        }
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>

                  <pre tabIndex={0} className="bg-muted p-4 rounded-lg overflow-x-auto text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <code>{generatedCode.code}</code>
                  </pre>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Detailed Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Braces className="h-5 w-5" />
                Detailed Code Analysis
              </CardTitle>
              <CardDescription>
                Comprehensive breakdown of the accessibility implementation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="breakdown" className="w-full">
                <TabsList className="flex w-full overflow-x-auto justify-start md:grid md:grid-cols-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  <TabsTrigger value="breakdown" className="flex-shrink-0">Code Breakdown</TabsTrigger>
                  <TabsTrigger value="context" className="flex-shrink-0">
                    Accessibility Context
                  </TabsTrigger>
                  <TabsTrigger value="example" className="flex-shrink-0">Real-World Example</TabsTrigger>
                </TabsList>

                <TabsContent value="breakdown" className="space-y-4">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    {/* Model text is shown as text, never as HTML: explanations often name tags such as <button>,
                        which must be read, not rendered. */}
                    <div className="whitespace-pre-line">{generatedCode.detailedAnalysis.code_breakdown || ""}</div>
                  </div>
                </TabsContent>

                <TabsContent value="context" className="space-y-4">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    {/* Model text is shown as text, never as HTML: explanations often name tags such as <button>,
                        which must be read, not rendered. */}
                    <div className="whitespace-pre-line">{generatedCode.detailedAnalysis.accessibility_context || ""}</div>
                  </div>
                </TabsContent>

                <TabsContent value="example" className="space-y-4">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    {/* Model text is shown as text, never as HTML: explanations often name tags such as <button>,
                        which must be read, not rendered. */}
                    <div className="whitespace-pre-line">{generatedCode.detailedAnalysis.real_world_example || ""}</div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Implementation Examples */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="h-5 w-5" />
                Implementation Examples
              </CardTitle>
              <CardDescription>
                Different ways to use and integrate the component
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="flex w-full overflow-x-auto justify-start md:grid md:grid-cols-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  <TabsTrigger value="basic" className="flex-shrink-0">Basic Usage</TabsTrigger>
                  <TabsTrigger value="advanced" className="flex-shrink-0">Advanced Usage</TabsTrigger>
                  <TabsTrigger value="integration" className="flex-shrink-0">
                    Full Integration
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Basic Implementation</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyCode(generatedCode.examples.basic_usage, "basic")
                      }
                    >
                      {copiedTab === "basic" ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}{" "}
                      {copiedTab === "basic" ? "Copied!" : "Copy"}
                    </Button>
                  </div>
                  <pre tabIndex={0} className="bg-muted p-4 rounded-lg overflow-x-auto text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <code>{generatedCode.examples.basic_usage}</code>
                  </pre>
                </TabsContent>

                <TabsContent value="advanced" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Advanced Configuration</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyCode(
                          generatedCode.examples.advanced_usage,
                          "advanced"
                        )
                      }
                    >
                      {copiedTab === "advanced" ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}{" "}
                      {copiedTab === "advanced" ? "Copied!" : "Copy"}
                    </Button>
                  </div>
                  <pre tabIndex={0} className="bg-muted p-4 rounded-lg overflow-x-auto text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <code>{generatedCode.examples.advanced_usage}</code>
                  </pre>
                </TabsContent>

                <TabsContent value="integration" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Full Integration Example</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyCode(
                          generatedCode.examples.full_integration,
                          "integration"
                        )
                      }
                    >
                      {copiedTab === "integration" ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}{" "}
                      {copiedTab === "integration" ? "Copied!" : "Copy"}
                    </Button>
                  </div>
                  <pre tabIndex={0} className="bg-muted p-4 rounded-lg overflow-x-auto text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <code>{generatedCode.examples.full_integration}</code>
                  </pre>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Accessibility Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Eye className="h-5 w-5" />
                  Accessibility Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {generatedCode.accessibility.features.length === 0 ? (
                    <li className="text-sm text-muted-foreground">
                      No accessibility features provided.
                    </li>
                  ) : (
                    generatedCode.accessibility.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Layers className="h-5 w-5" />
                  WCAG Compliance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {generatedCode.accessibility.wcagCompliance.length === 0 ? (
                    <li className="text-sm text-muted-foreground">
                      No WCAG items provided.
                    </li>
                  ) : (
                    generatedCode.accessibility.wcagCompliance.map(
                      (item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-sm"
                        >
                          <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      )
                    )
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Keyboard className="h-5 w-5" />
                  Testing Guide
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {generatedCode.accessibility.testing.length === 0 ? (
                    <li className="text-sm text-muted-foreground">
                      No testing steps provided.
                    </li>
                  ) : (
                    generatedCode.accessibility.testing.map((t, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Hand className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Lightbulb className="h-5 w-5" />
                  Best Practices
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {generatedCode.accessibility.bestPractices.length === 0 ? (
                    <li className="text-sm text-muted-foreground">
                      No best practices provided.
                    </li>
                  ) : (
                    generatedCode.accessibility.bestPractices.map((p, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Lightbulb className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <span>{p}</span>
                      </li>
                    ))
                  )}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Common Mistakes & Enhancements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                  Common Mistakes to Avoid
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {generatedCode.accessibility.common_mistakes_to_avoid.length >
                  0 ? (
                    generatedCode.accessibility.common_mistakes_to_avoid.map(
                      (c, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-sm"
                        >
                          <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                          <span>{c}</span>
                        </li>
                      )
                    )
                  ) : (
                    <li className="text-sm text-muted-foreground">
                      No common mistakes provided by the analysis.
                    </li>
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg text-blue-600">
                  <Zap className="h-5 w-5" />
                  Enhancement Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {generatedCode.accessibility.enhancement_suggestions.length >
                  0 ? (
                    generatedCode.accessibility.enhancement_suggestions.map(
                      (e, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-sm"
                        >
                          <Zap className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span>{e}</span>
                        </li>
                      )
                    )
                  ) : (
                    <li className="text-sm text-muted-foreground">
                      No enhancement suggestions provided.
                    </li>
                  )}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Implementation Summary & Credits */}
          <Card>
            <CardHeader>
              <CardTitle>Implementation Summary</CardTitle>
              <CardDescription>
                Key points for successful implementation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground leading-relaxed">
                This component was generated with accessibility-first design and
                includes explanations and integration guidance.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Implementation Steps:</h4>
                  <ul className="space-y-1 text-sm">
                    {generatedCode.accessibility.implementation.length === 0 ? (
                      <li className="text-sm text-muted-foreground">
                        No implementation steps provided.
                      </li>
                    ) : (
                      generatedCode.accessibility.implementation.map(
                        (step, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">
                              {i + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        )
                      )
                    )}
                  </ul>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                    <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                      Credits & Status
                    </h4>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      Credits used:{" "}
                      <strong>{generatedCode.creditsUsed ?? 0}</strong>
                      <br />
                      Remaining credits:{" "}
                      <strong>
                        {generatedCode.remainingCredits ?? "not available"}
                      </strong>
                    </p>
                  </div>

                  <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                      Before You Ship
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Treat this as a starting draft; run
                      your usual integration tests and accessibility
                      verification before shipping.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
