import { NextResponse } from "next/server";
import { reviewSingleImage } from "@/lib/alt-text-audit/review";
import { PublicUrlError, assertPublicUrl, parsePublicUrl } from "@/lib/public-url";
import { assertRobotsAllow, botHeaders } from "@/lib/bot/fetch";
import { currentUser } from "@clerk/nextjs/server";
import { hasEnoughCredits, logFailedToolRun, useCredits } from "@/lib/credits";
import { errorLogger } from "@/lib/error-logger";
import { checkTrialLimit, recordTrialUsage } from "@/lib/trial-usage";
import { getLanguageConfig } from "@/lib/alt-text-languages";
import { getStyleConfig } from "@/lib/alt-text-styles";

export const runtime = "nodejs";
export const maxDuration = 60;

// One image, through the same engine as the Alt Text Checker's page review: the model decides what
// the image does where it will appear (informative, a link or button, decorative, an image of text,
// a chart or diagram), whether it needs alt text at all, and what it should say, plus a long
// description for complex images. Language, style and length preferences are passed on as extra
// instructions.

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

class ImageInputError extends Error {}

/** Reads an uploaded data: URL, or fetches a public image URL with the same SSRF guard as the URL tools. */
async function loadImage(source: string): Promise<{ bytes: Uint8Array; mediaType: string }> {
  if (source.startsWith("data:image/")) {
    const match = source.match(/^data:(image\/[a-z+.-]+);base64,(.+)$/i);
    if (!match) throw new ImageInputError("That uploaded image could not be read. Please try another file.");
    const mediaType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
    if (!IMAGE_TYPES.includes(mediaType)) throw new ImageInputError("Unsupported image format. Please use JPG, PNG, GIF or WebP.");
    const bytes = new Uint8Array(Buffer.from(match[2], "base64"));
    if (bytes.byteLength > MAX_IMAGE_BYTES) throw new ImageInputError("Image size should be less than 5MB.");
    return { bytes, mediaType };
  }
  let url = await parsePublicUrl(source);
  await assertRobotsAllow(url);
  for (let hop = 0; hop < 4; hop++) {
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000), headers: botHeaders(url, { Accept: IMAGE_TYPES.join(",") }) });
    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      url = new URL(response.headers.get("location")!, url);
      await assertPublicUrl(url);
      continue;
    }
    if (!response.ok) throw new ImageInputError(`That image address returned an error (${response.status}). Check the address, or upload the file instead.`);
    const mediaType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!IMAGE_TYPES.includes(mediaType)) throw new ImageInputError("That address is not a JPG, PNG, GIF or WebP image. Upload the file instead.");
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > MAX_IMAGE_BYTES) throw new ImageInputError("That image is larger than 5MB. Upload a smaller copy instead.");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_IMAGE_BYTES) throw new ImageInputError("That image is larger than 5MB. Upload a smaller copy instead.");
    return { bytes, mediaType };
  }
  throw new ImageInputError("That image address redirects too many times. Upload the file instead.");
}

export async function POST(req: Request) {
  let user: Awaited<ReturnType<typeof currentUser>> = null;

  try {
    // Check authentication
    user = await currentUser();

    // If not authenticated, check trial usage
    if (!user) {
      const trialStatus = await checkTrialLimit("alt_text_generator");
      if (!trialStatus.allowed) {
        return NextResponse.json(
          {
            error: trialStatus.message,
            code: "TRIAL_LIMIT_EXCEEDED",
            trialStatus: {
              remaining: trialStatus.remaining,
              resetTime: trialStatus.resetTime,
            },
          },
          { status: 403 }
        );
      }
    }

    // Parse and validate request body
    const body = await req.json();
    const {
      imageUrl,
      context,
      lengthPreference = "medium",
      targetWordCount = 40,
      language = "en",
      style = "default",
      currentAlt,
      linkPurpose,
      onlyContentOfControl,
    } = body;

    // Get language and style configurations
    const languageConfig = getLanguageConfig(language);
    const styleConfig = getStyleConfig(style);

    if (!imageUrl) {
      return NextResponse.json(
        {
          error:
            "Image is required. Please upload an image or provide a valid image URL.",
        },
        { status: 400 }
      );
    }

    // Validate image format
    const isBase64 = imageUrl.startsWith("data:image/");
    const isHttpUrl =
      imageUrl.startsWith("http://") || imageUrl.startsWith("https://");

    if (!isBase64 && !isHttpUrl) {
      return NextResponse.json(
        {
          error:
            "Invalid image format. Please provide a valid image URL or upload an image file.",
        },
        { status: 400 }
      );
    }

    // Check credit availability (only for authenticated users)
    if (user) {
      const hasCredits = await hasEnoughCredits("alt_text_generator", user.id);
      if (!hasCredits) {
        return NextResponse.json(
          {
            error:
              "Insufficient credits. You need 1 credit to generate alt text.",
            code: "INSUFFICIENT_CREDITS",
          },
          { status: 402 }
        );
      }
    }

    const lengthGuideline: Record<string, string> = {
      short: `Keep suggestedAlt concise, about ${targetWordCount} words, with only the essential details.`,
      medium: `Aim for about ${targetWordCount} words in suggestedAlt, balancing brevity with useful detail.`,
      long: `Aim for about ${targetWordCount} words in suggestedAlt, including the important visual details.`,
      comprehensive: `The person wants a thorough description of about ${targetWordCount} words. Keep suggestedAlt to the essentials and put the fuller description in longDescription, whatever the role.`,
      custom: `Aim for about ${targetWordCount} words in suggestedAlt.`,
    };
    const instructions = [
      lengthGuideline[lengthPreference] ?? lengthGuideline.medium,
      languageConfig ? `Language: ${languageConfig.promptInstruction}` : "",
      styleConfig ? `Style (${styleConfig.name}): ${styleConfig.promptInstruction}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const startTime = Date.now();
    const image = await loadImage(imageUrl);
    const verdict = await reviewSingleImage({
      image: image.bytes,
      mediaType: image.mediaType,
      context: {
        currentAlt: typeof currentAlt === "string" ? currentAlt.slice(0, 500) : undefined,
        surroundingText: typeof context === "string" ? context.trim().slice(0, 1500) : undefined,
        linkPurpose: typeof linkPurpose === "string" ? linkPurpose.trim().slice(0, 300) : undefined,
        onlyContentOfControl: onlyContentOfControl === true,
        instructions,
        pageLanguage: language,
      },
      signal: AbortSignal.timeout(45_000),
    });
    if (!verdict) throw new Error("Generated alt text is too short or empty");
    const processingTime = Date.now() - startTime;

    const decorative = verdict.verdict === "should_be_decorative" || verdict.verdict === "decorative_and_fine";
    const altText = decorative ? "" : verdict.suggestedAlt;
    if (!decorative && !altText) throw new Error("Generated alt text is too short or empty");
    const wordCount = altText ? altText.split(/\s+/).length : 0;
    const output = {
      altText,
      decorative,
      verdict: verdict.verdict,
      role: verdict.role,
      reason: verdict.reason,
      longDescription: verdict.longDescription ?? "",
      wordCount,
      lengthPreference,
      language,
      style,
    };

    // Charge only after a usable answer: credits for signed-in visitors, a trial use otherwise.
    if (user) {
      const creditResult = await useCredits(
        "alt_text_generator",
        {
          imageUrl: imageUrl.startsWith("data:") ? "[Base64 Image]" : imageUrl,
          context,
          linkPurpose,
          onlyContentOfControl,
          lengthPreference,
          targetWordCount,
        },
        { altText, decorative, role: verdict.role, processingTime, wordCount },
        user.id
      );
      return NextResponse.json({ ...output, creditsUsed: creditResult.creditsUsed, remainingCredits: creditResult.remainingCredits });
    }
    await recordTrialUsage("alt_text_generator");
    return NextResponse.json(output);
  } catch (error) {
    console.error("Error generating alt text:", error);

    // Enhanced error logging
    errorLogger.logMajorError("Alt text generation failed", {
      component: "generate-alt-text-api",
      error: error instanceof Error ? error : new Error(String(error)),
      userId: user?.id || "unknown",
    });

    if (error instanceof ImageInputError || error instanceof PublicUrlError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logFailedToolRun({ userId: user?.id, tool: "alt_text_generator", error });

    // Handle specific model errors
    if (error instanceof Error) {
      if (error.message.includes("API key")) {
        return NextResponse.json(
          {
            error:
              "Service configuration error. Our team has been notified. Please try again in a few minutes.",
          },
          { status: 500 }
        );
      }

      if (
        error.message.includes("rate limit") ||
        error.message.includes("quota")
      ) {
        return NextResponse.json(
          {
            error:
              "Our AI service is temporarily busy. Please try again in a moment.",
          },
          { status: 429 }
        );
      }

      if (
        error.message.includes("content filter") ||
        error.message.includes("safety")
      ) {
        return NextResponse.json(
          {
            error:
              "This image cannot be processed due to content restrictions. Please try a different image.",
          },
          { status: 400 }
        );
      }

      if (error.message.includes("image") && error.message.includes("format")) {
        return NextResponse.json(
          {
            error:
              "Unsupported image format. Please use JPG, PNG, GIF, or WebP format.",
          },
          { status: 400 }
        );
      }

      if (error.message.includes("Insufficient credits")) {
        return NextResponse.json(
          {
            error: error.message,
            code: "INSUFFICIENT_CREDITS",
          },
          { status: 402 }
        );
      }

      // Log specific error details for debugging
      if (
        error.message.includes("too short") ||
        error.message.includes("empty")
      ) {
        errorLogger.logMinorError(
          "Alt text generation produced invalid output",
          {
            component: "generate-alt-text-api",
            userId: user?.id,
            error: error.message,
          }
        );
        return NextResponse.json(
          {
            error:
              "Failed to generate meaningful alt text. Please try with a different image or add more context.",
          },
          { status: 500 }
        );
      }
    }

    // Generic error response
    return NextResponse.json(
      {
        error:
          "Failed to generate alt text. Please check your image and try again.",
      },
      { status: 500 }
    );
  }
}
