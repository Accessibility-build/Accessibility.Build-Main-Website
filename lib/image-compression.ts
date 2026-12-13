/**
 * Client-side image preparation for uploads.
 *
 * The AI tools send an image as base64 inside a JSON body, and the platform rejects bodies over
 * about 4.5 MB, so a file over roughly 3 MB never reaches the server: the browser gets an error
 * page instead of an answer. Large images are therefore scaled down and re-encoded here first.
 * The long edge is kept at 2,000 pixels by default, enough for a vision model to read text inside
 * the image.
 */

/** The formats the server accepts as they are. Anything else the browser can open is converted to JPEG. */
export const UPLOADABLE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export interface PrepareImageOptions {
  /** Largest file sent without re-encoding, and the size the re-encoded image must come under. */
  maxBytes?: number;
  /** Longest edge, in pixels, after scaling down. */
  maxEdge?: number;
  /** JPEG quality for the first attempt, from 0 to 1. */
  quality?: number;
}

export interface PreparedImage {
  /** A data: URL ready to send. */
  dataUrl: string;
  mediaType: string;
  /** Size of the image that will be sent, in bytes. */
  bytes: number;
  /** Size of the file the person chose, in bytes. */
  originalBytes: number;
  /** Pixel size of the image that will be sent. Zero when the file was sent untouched and never decoded. */
  width: number;
  height: number;
  /** True when the image was scaled down or re-encoded before upload. */
  changed: boolean;
}

const DEFAULTS: Required<PrepareImageOptions> = {
  maxBytes: 3 * 1024 * 1024,
  maxEdge: 2000,
  quality: 0.85,
};

/** Thrown with a message that can be shown to the person as it is. */
export class ImagePreparationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImagePreparationError";
  }
}

/** The size an image should be drawn at so its long edge is at most `maxEdge`. Never scales up. */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number; scale: number } {
  const longest = Math.max(width, height);
  if (!(longest > 0) || !(maxEdge > 0)) return { width: 0, height: 0, scale: 0 };
  const scale = Math.min(1, maxEdge / longest);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  };
}

/** The number of bytes a base64 data: URL decodes to. */
export function dataUrlByteLength(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  const base64 = comma === -1 ? dataUrl : dataUrl.slice(comma + 1);
  if (base64.length === 0) return 0;
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/** Whether a file can be sent as it is: a format the server accepts, at a size that will arrive. */
export function canUploadUnchanged(file: { type: string; size: number }, maxBytes: number = DEFAULTS.maxBytes): boolean {
  return UPLOADABLE_IMAGE_TYPES.includes(file.type) && file.size <= maxBytes;
}

/**
 * The attempts made to get an image under the size limit, in order: first lower the JPEG quality,
 * then shrink the long edge, never below 800 pixels.
 */
export function compressionPlan(maxEdge: number = DEFAULTS.maxEdge, quality: number = DEFAULTS.quality): { maxEdge: number; quality: number }[] {
  const plan: { maxEdge: number; quality: number }[] = [];
  for (const q of [quality, 0.75, 0.6]) {
    if (!plan.some((step) => step.quality === q)) plan.push({ maxEdge, quality: q });
  }
  for (let edge = Math.round(maxEdge * 0.8); edge >= 800; edge = Math.round(edge * 0.8)) {
    plan.push({ maxEdge: edge, quality: 0.6 });
  }
  return plan;
}

/** Get file size in human-readable format */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new ImagePreparationError("Failed to read the file. Please try again."));
    reader.readAsDataURL(blob);
  });
}

type Drawable = { source: CanvasImageSource; width: number; height: number; release: () => void };

/** Opens the file as something a canvas can draw, honouring the photo's rotation where the browser can. */
async function decode(file: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Some formats (SVG among them) only open through an <img>; fall through.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("decode failed"));
      element.src = url;
    });
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new ImagePreparationError("This image could not be opened in your browser. Please try a JPG, PNG, GIF or WebP file.");
  }
}

function encodeJpeg(drawable: Drawable, maxEdge: number, quality: number): Promise<{ blob: Blob; width: number; height: number }> {
  const { width, height } = fitWithin(drawable.width, drawable.height, maxEdge);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return Promise.reject(new ImagePreparationError("Your browser could not resize this image. Please upload a smaller copy."));
  // JPEG has no transparency: without a fill, transparent areas would come out black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(drawable.source, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve({ blob, width, height });
        else reject(new ImagePreparationError("Your browser could not resize this image. Please upload a smaller copy."));
      },
      "image/jpeg",
      quality
    );
  });
}

/**
 * Returns a data: URL the upload routes will accept. A JPG, PNG, GIF or WebP that is already small
 * enough is passed through untouched. Anything larger, or in another format the browser can open,
 * is scaled to `maxEdge` and re-encoded as JPEG until it fits in `maxBytes`.
 */
export async function prepareImageForUpload(file: File, options: PrepareImageOptions = {}): Promise<PreparedImage> {
  const settings = { ...DEFAULTS, ...options };

  if (canUploadUnchanged(file, settings.maxBytes)) {
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, mediaType: file.type, bytes: file.size, originalBytes: file.size, width: 0, height: 0, changed: false };
  }

  const drawable = await decode(file);
  try {
    if (!(drawable.width > 0) || !(drawable.height > 0)) {
      throw new ImagePreparationError("This image could not be opened in your browser. Please try a JPG, PNG, GIF or WebP file.");
    }
    for (const step of compressionPlan(settings.maxEdge, settings.quality)) {
      const encoded = await encodeJpeg(drawable, step.maxEdge, step.quality);
      if (encoded.blob.size <= settings.maxBytes) {
        const dataUrl = await readAsDataUrl(encoded.blob);
        return {
          dataUrl,
          mediaType: "image/jpeg",
          bytes: encoded.blob.size,
          originalBytes: file.size,
          width: encoded.width,
          height: encoded.height,
          changed: true,
        };
      }
    }
    throw new ImagePreparationError(`This image is still over ${formatFileSize(settings.maxBytes)} after resizing. Please upload a smaller copy.`);
  } finally {
    drawable.release();
  }
}
