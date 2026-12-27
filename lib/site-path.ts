/**
 * True only for a path on this site. A leading "/" is not enough: browsers read "//host" and
 * "/\host" as another site, and drop tabs and newlines inside a URL. Use it before storing or
 * linking a path that came from a visitor.
 */
export function isSitePath(value: string | null | undefined): boolean {
  return typeof value === "string" && /^\/(?![/\\])[^\s\\\u0000-\u001f\u007f]*$/.test(value)
}

/** The path without its query and fragment, or null when it is not a path on this site. */
export function cleanSitePath(value: string | null | undefined): string | null {
  const path = value?.split(/[?#]/)[0]
  return path && isSitePath(path) ? path : null
}
