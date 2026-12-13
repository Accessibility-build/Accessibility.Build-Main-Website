/**
 * Input limits shared by the AI tool routes and the forms that post to them. Plain constants with
 * no imports, so client components can read them without pulling server code into the bundle.
 */
export const AI_TOOL_LIMITS = {
  /** Issue descriptions, component descriptions and custom requirements. */
  description: 4_000,
  /** Pasted code. */
  code: 20_000,
  /** Uploaded file names that end up in a prompt. */
  fileName: 200,
  /** Short pick-list values such as a framework or component type. */
  option: 100,
} as const

/**
 * Uploads travel as base64 inside a JSON body, and the platform rejects request bodies over about
 * 4.5 MB. Base64 adds a third, so 3 MB of file is the most that reliably arrives.
 */
export const UPLOAD_LIMIT_BYTES = 3 * 1024 * 1024
export const UPLOAD_LIMIT_LABEL = "3 MB"

/** Largest JSON body a route should expect: the upload limit as base64, plus the other fields. */
export const UPLOAD_BODY_LIMIT_BYTES = Math.ceil((UPLOAD_LIMIT_BYTES * 4) / 3) + 64 * 1024

/** Images larger than this, in bytes or on their long edge, are resized in the browser before upload. */
export const IMAGE_SOURCE_LIMIT_BYTES = 20 * 1024 * 1024
export const IMAGE_SOURCE_LIMIT_LABEL = "20 MB"
/** Long edge kept after resizing: enough for a vision model to read text inside the image. */
export const IMAGE_LONG_EDGE_PX = 2_000

/** How long a model call may run. The platform stops API routes at 60 seconds, so this stays under it to leave time to refund. */
export const MODEL_TIMEOUT_MS = 50_000
/** Retries allowed on a model call (the SDK default is 2, with a 10 minute timeout). */
export const MODEL_MAX_RETRIES = 1

/** Header carrying the value a client repeats when it retries the same submission. */
export const IDEMPOTENCY_HEADER = "x-idempotency-key"
