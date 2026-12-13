import { NextResponse } from "next/server";
import { reviewSingleImage } from "@/lib/alt-text-audit/review";
import { PublicUrlError, assertPublicUrl, parsePublicUrl } from "@/lib/public-url";
import { assertRobotsAllow, botHeaders } from "@/lib/bot/fetch";
import { currentUser } from "@clerk/nextjs/server";
import { errorLogger } from "@/lib/error-logger";
import { getLanguageConfig } from "@/lib/alt-text-languages";
import { getStyleConfig } from "@/lib/alt-text-styles";
import { aiToolRateLimit } from "@/lib/rate-limit";
import { IDEMPOTENCY_HEADER, UPLOAD_BODY_LIMIT_BYTES, UPLOAD_LIMIT_BYTES, UPLOAD_LIMIT_LABEL } from "@/lib/tools/ai-tool-limits";
import { AltTextSchema, parseToolBody } from "@/lib/tools/ai-tool-schemas";
import {
  ToolRefusalError,
  isAbort,
  jsonError,
  modelSignal,
  readIdempotencyKey,
  readJsonBody,
  refusalResponse,
  startToolRun,
} from "@/lib/tools/tool-run";

export const runtime = "nodejs";
export const maxDuration = 60;

// One image, through the same engine as the Alt Text Checker's page review: the model decides what
// the image does where it will appear (informative, a link or button, decorative, an image of text,
// a chart or diagram), whether it needs alt text at all, and what it should say, plus a long
// description for complex images. Language, style and length preferences are passed on as extra
// instructions.

/** Largest image fetched from a web address. Uploads are smaller: see readUploadedImage. */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const rateLimit = aiToolRateLimit();

class ImageInputError extends Error {}

type LoadedImage = { bytes: Uint8Array; mediaType: string };

/**
 * Decodes an uploaded data: URL. The upload arrives as base64 inside the JSON body, which the
 * platform caps at about 4.5 MB, so 3 MB of image is the most that can get here; the browser
 * resizes anything larger first.
 */
function readUploadedImage(source: string): LoadedImage {
  const match = source.match(/^data:(image\/[a-z+.-]+);base64,(.+)$/i);
  if (!match) throw new ImageInputError("That uploaded image could not be read. Please try another file.");
  const mediaType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  if (!IMAGE_TYPES.includes(mediaType)) throw new ImageInputError("Unsupported image format. Please use JPG, PNG, GIF or WebP.");
  const bytes = new Uint8Array(Buffer.from(match[2], "base64"));
  if (bytes.byteLength === 0) throw new ImageInputError("That uploaded image could not be read. Please try another file.");
  if (bytes.byteLength > UPLOAD_LIMIT_BYTES) throw new ImageInputError(`Uploaded images must be ${UPLOAD_LIMIT_LABEL} or smaller.`);
  return { bytes, mediaType };
}

/** Fetches a public image URL with the same SSRF guard as the URL tools. */
async function fetchRemoteImage(source: string): Promise<LoadedImage> {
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
  const startedAt = Date.now();
  let userId: string | null = null;

  try {
    const user = await currentUser();
    userId = user?.id ?? null;

    const limited = await rateLimit(req, { userId });
    if (limited) return limited;

    const read = await readJsonBody(
      req,
      UPLOAD_BODY_LIMIT_BYTES + 128 * 1024,
      `That image is too large to upload. Uploaded images must be ${UPLOAD_LIMIT_LABEL} or smaller.`
    );
    if (!read.ok) return read.response;
    const parsed = parseToolBody(AltTextSchema, read.body);
    if (!parsed.ok) return jsonError(400, parsed.error, { code: "INVALID_INPUT" });
    const { imageUrl, context, lengthPreference, targetWordCount, language, style, currentAlt, linkPurpose, onlyContentOfControl } = parsed.data;

    // Get language and style configurations
    const languageConfig = getLanguageConfig(language);
    const styleConfig = getStyleConfig(style);

    // Validate image format
    const isBase64 = imageUrl.startsWith("data:image/");
    const isHttpUrl = imageUrl.startsWith("http://") || imageUrl.startsWith("https://");
    if (!isBase64 && !isHttpUrl) {
      return jsonError(400, "Invalid image format. Please provide a valid image URL or upload an image file.");
    }

    // An upload is decoded and measured before anything is reserved: a file that cannot be read
    // should not touch the person's credits or free uses at all.
    let image: LoadedImage | null = null;
    if (isBase64) {
      try {
        image = readUploadedImage(imageUrl);
      } catch (error) {
        return jsonError(400, error instanceof Error ? error.message : "That uploaded image could not be read. Please try another file.");
      }
    }

    // Credits (signed in) or a free use (guest) are held before the image is fetched or the model is called.
    const started = await startToolRun({
      tool: "alt_text_generator",
      userId,
      idempotencyKey: readIdempotencyKey(req.headers.get(IDEMPOTENCY_HEADER)),
      headers: req.headers,
    });
    if (!started.ok) return refusalResponse(started.refusal);
    const run = started.run;
    const inputData = {
      imageUrl: isBase64 ? "[Base64 Image]" : imageUrl.slice(0, 2000),
      context: context?.slice(0, 1500),
      linkPurpose: linkPurpose?.slice(0, 300),
      onlyContentOfControl,
      lengthPreference,
      targetWordCount,
    };

    try {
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

      image ??= await fetchRemoteImage(imageUrl);
      const verdict = await reviewSingleImage({
        image: image.bytes,
        mediaType: image.mediaType,
        context: {
          currentAlt: currentAlt?.slice(0, 500),
          surroundingText: context?.trim().slice(0, 1500),
          linkPurpose: linkPurpose?.trim().slice(0, 300),
          onlyContentOfControl: onlyContentOfControl === true,
          instructions,
          pageLanguage: language,
        },
        // Stops at the deadline, and when the visitor leaves.
        signal: modelSignal(req, startedAt),
      });
      if (!verdict) throw new Error("Generated alt text is too short or empty");
      const processingTime = Date.now() - startedAt;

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

      // The run is recorded as paid for before the answer leaves the server. For a guest the
      // receipt carries the free uses left, straight from the trial API.
      const receipt = await run.finish({
        inputData,
        outputData: { altText, decorative, role: verdict.role, processingTime, wordCount },
        processingTime,
      });
      return NextResponse.json({ ...output, ...receipt });
    } catch (error) {
      if (error instanceof ToolRefusalError) return refusalResponse(error.refusal);
      console.error("Error generating alt text:", error);

      const badInput = error instanceof ImageInputError || error instanceof PublicUrlError;
      // The credits or the free use go back. An address that cannot be used is the person's input,
      // not a failed run, and is worded so the failure log leaves it out.
      await run.cancel(badInput ? "the image could not be loaded" : "the alt text could not be written", {
        error: badInput ? new Error(`Invalid URL or image: ${(error as Error).message}`) : error,
        inputData,
        processingTime: Date.now() - startedAt,
      });

      if (badInput) return jsonError(400, (error as Error).message);

      errorLogger.logMajorError("Alt text generation failed", {
        component: "generate-alt-text-api",
        error: error instanceof Error ? error : new Error(String(error)),
        userId: userId || "unknown",
      });

      if (isAbort(error)) {
        return jsonError(504, "That took too long and was stopped. You were not charged. Please try again.", { code: "TIMEOUT" });
      }

      // Handle specific model errors
      if (error instanceof Error) {
        if (error.message.includes("API key")) {
          return jsonError(500, "Service configuration error. Our team has been notified. You were not charged. Please try again in a few minutes.");
        }
        if (error.message.includes("rate limit") || error.message.includes("quota")) {
          return jsonError(429, "Our AI service is temporarily busy. You were not charged. Please try again in a moment.");
        }
        if (error.message.includes("content filter") || error.message.includes("safety")) {
          return jsonError(400, "This image cannot be processed due to content restrictions. You were not charged. Please try a different image.");
        }
        if (error.message.includes("image") && error.message.includes("format")) {
          return jsonError(400, "Unsupported image format. Please use JPG, PNG, GIF, or WebP format.");
        }
        if (error.message.includes("too short") || error.message.includes("empty")) {
          return jsonError(500, "Failed to generate meaningful alt text. You were not charged. Please try with a different image or add more context.");
        }
      }

      return jsonError(500, "Failed to generate alt text. You were not charged. Please check your image and try again.");
    }
  } catch (error) {
    // Nothing was reserved yet if control reaches here.
    console.error("Alt text request failed before it started:", error);
    errorLogger.logMajorError("Alt text generation failed", {
      component: "generate-alt-text-api",
      error: error instanceof Error ? error : new Error(String(error)),
      userId: userId || "unknown",
    });
    return jsonError(500, "Failed to generate alt text. Please check your image and try again.");
  }
}
