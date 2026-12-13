/**
 * The one place that decides which request header holds the visitor's address.
 *
 * The site runs on Vercel with DNS-only Cloudflare records, so Vercel's edge is the first proxy a
 * visitor reaches. Vercel overwrites `x-forwarded-for` with the connecting address and sets
 * `x-real-ip` to the same value (https://vercel.com/docs/headers/request-headers), so a visitor
 * cannot choose either. Every other address header (`cf-connecting-ip`, `true-client-ip`,
 * `x-client-ip` and the rest) reaches the app exactly as the visitor sent it and is never read here.
 */

/** Anything with a `get(name)` like `Headers`: a `Request`'s headers, or `await headers()` from next/headers. */
export interface HeaderReader {
  get(name: string): string | null
}

const IPV4 = /^(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
/** Loose IPv6 shape: hex groups and colons, optionally ending in a dotted IPv4 part. */
const IPV6 = /^(?=.*:.*:)[0-9a-f:]{2,39}(?::\d{1,3}(?:\.\d{1,3}){3})?$/i

function asAddress(value: string | null | undefined): string | null {
  const candidate = value?.trim()
  if (!candidate || candidate.length > 45) return null
  return IPV4.test(candidate) || IPV6.test(candidate) ? candidate.toLowerCase() : null
}

/**
 * The visitor's IP address, or null when the platform did not supply one. Prefers `x-real-ip`,
 * then the first hop of `x-forwarded-for`. A value that is not an IP address is treated as missing.
 */
export function getClientIp(headers: HeaderReader | null | undefined): string | null {
  if (!headers) return null
  return asAddress(headers.get('x-real-ip')) ?? asAddress(headers.get('x-forwarded-for')?.split(',')[0])
}
