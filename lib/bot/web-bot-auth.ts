import { createHash, createPrivateKey, createPublicKey, randomBytes, sign, type KeyObject } from "node:crypto"
import { SIGNATURE_AGENT } from "./identity"

/**
 * Web Bot Auth: HTTP Message Signatures (RFC 9421) with an Ed25519 key, the way Cloudflare verifies
 * bots that have no fixed IP range (we run on Vercel, so we have none).
 *
 * Every outbound request carries
 *   Signature-Agent: "https://accessibility.build"
 *   Signature-Input: sig1=("@authority" "signature-agent");created=...;expires=...;keyid="...";alg="ed25519";nonce="...";tag="web-bot-auth"
 *   Signature: sig1=:<base64>:
 * and https://accessibility.build/.well-known/http-message-signatures-directory publishes the public
 * key, itself signed with tag "http-message-signatures-directory".
 *
 * The private key is WEB_BOT_AUTH_PRIVATE_KEY: the 32-byte Ed25519 seed as base64url (JWK "d"), or a
 * PKCS#8 PEM. Generate one with `node scripts/bot/generate-web-bot-auth-key.mjs`. Without it nothing
 * is signed and the directory answers 404, so local development needs no setup.
 *
 * Specs: draft-meunier-web-bot-auth-architecture, draft-meunier-http-message-signatures-directory,
 * https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/
 */

export const REQUEST_TAG = "web-bot-auth"
export const DIRECTORY_TAG = "http-message-signatures-directory"
export const DIRECTORY_CONTENT_TYPE = "application/http-message-signatures-directory+json"
/** Short, so a captured signature is useless soon after. Cloudflare: "A minute is often sufficient." */
const REQUEST_VALIDITY_SECONDS = 60
/** The directory may sit in a CDN cache for up to an hour; its signature must outlive that. */
const DIRECTORY_VALIDITY_SECONDS = 24 * 60 * 60

export interface PublicJwk {
  kty: "OKP"
  crv: "Ed25519"
  x: string
}

interface SigningKey {
  privateKey: KeyObject
  jwk: PublicJwk
  keyid: string
}

// PKCS#8 wrapper for a raw Ed25519 seed: SEQUENCE { version 0, AlgorithmIdentifier 1.3.101.112, OCTET STRING { OCTET STRING seed } }.
const ED25519_PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex")

/** RFC 7638 thumbprint of an OKP key: SHA-256 over the required members in lexicographic order. */
export function jwkThumbprint(jwk: PublicJwk): string {
  const canonical = JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x })
  return createHash("sha256").update(canonical).digest("base64url")
}

export function signingKeyFrom(secret: string): SigningKey {
  const value = secret.trim()
  let privateKey: KeyObject
  if (value.startsWith("-----BEGIN")) {
    privateKey = createPrivateKey(value)
  } else {
    const seed = Buffer.from(value, "base64url")
    if (seed.length !== 32) throw new Error("WEB_BOT_AUTH_PRIVATE_KEY must be a 32-byte Ed25519 seed in base64url, or a PKCS#8 PEM.")
    privateKey = createPrivateKey({ key: Buffer.concat([ED25519_PKCS8_PREFIX, seed]), format: "der", type: "pkcs8" })
  }
  if (privateKey.asymmetricKeyType !== "ed25519") throw new Error("WEB_BOT_AUTH_PRIVATE_KEY is not an Ed25519 key.")
  const exported = createPublicKey(privateKey).export({ format: "jwk" }) as { x?: string }
  if (!exported.x) throw new Error("Could not derive the Ed25519 public key.")
  const jwk: PublicJwk = { kty: "OKP", crv: "Ed25519", x: exported.x }
  return { privateKey, jwk, keyid: jwkThumbprint(jwk) }
}

let cached: { secret: string; key: SigningKey | null } | null = null

/** The configured key, or null when signing is off. A malformed key is logged once, not thrown per request. */
export function configuredSigningKey(): SigningKey | null {
  const secret = process.env.WEB_BOT_AUTH_PRIVATE_KEY?.trim() ?? ""
  if (cached && cached.secret === secret) return cached.key
  let key: SigningKey | null = null
  if (secret) {
    try {
      key = signingKeyFrom(secret)
    } catch (error) {
      console.error("Web Bot Auth disabled:", error instanceof Error ? error.message : error)
    }
  }
  cached = { secret, key }
  return key
}

/** RFC 9421 @authority: host in lower case, port only when it is not the scheme's default. URL.host does both. */
function authorityOf(target: URL | string): string {
  return (typeof target === "string" ? new URL(target) : target).host.toLowerCase()
}

/** RFC 8941 string serialisation, as the Signature-Agent field value and its signed component value. */
function sfString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`
}

function signatureParams(components: string, params: { created: number; expires: number; keyid: string; nonce: string; tag: string }): string {
  return `(${components});created=${params.created};expires=${params.expires};keyid=${sfString(params.keyid)};alg="ed25519";nonce=${sfString(params.nonce)};tag=${sfString(params.tag)}`
}

export interface SignatureOptions {
  /** Unix seconds; defaults to now. For tests. */
  now?: number
  /** For tests. */
  nonce?: string
  key?: SigningKey
}

/**
 * The three headers that sign a request to `target`, or an empty object when no key is configured.
 * Sign each request on its own: the signature covers the host, so a redirect to another host needs
 * a fresh one.
 */
export function webBotAuthHeaders(target: URL | string, options: SignatureOptions = {}): Record<string, string> {
  const key = options.key ?? configuredSigningKey()
  if (!key) return {}
  const created = options.now ?? Math.floor(Date.now() / 1000)
  const agent = sfString(SIGNATURE_AGENT)
  const params = signatureParams(`"@authority" "signature-agent"`, {
    created,
    expires: created + REQUEST_VALIDITY_SECONDS,
    keyid: key.keyid,
    nonce: options.nonce ?? randomBytes(64).toString("base64"),
    tag: REQUEST_TAG,
  })
  const base = [`"@authority": ${authorityOf(target)}`, `"signature-agent": ${agent}`, `"@signature-params": ${params}`].join("\n")
  const signature = sign(null, Buffer.from(base), key.privateKey).toString("base64")
  return {
    "Signature-Agent": agent,
    "Signature-Input": `sig1=${params}`,
    Signature: `sig1=:${signature}:`,
  }
}

/**
 * The key directory body and its response signature. `authority` is the Host the directory was
 * requested on: the signature covers it with ";req", per the directory draft.
 */
export function signedKeyDirectory(authority: string, options: SignatureOptions = {}): { body: string; headers: Record<string, string> } | null {
  const key = options.key ?? configuredSigningKey()
  if (!key) return null
  const created = options.now ?? Math.floor(Date.now() / 1000)
  const params = signatureParams(`"@authority";req`, {
    created,
    expires: created + DIRECTORY_VALIDITY_SECONDS,
    keyid: key.keyid,
    nonce: options.nonce ?? randomBytes(64).toString("base64"),
    tag: DIRECTORY_TAG,
  })
  const base = [`"@authority";req: ${authority.toLowerCase()}`, `"@signature-params": ${params}`].join("\n")
  const signature = sign(null, Buffer.from(base), key.privateKey).toString("base64")
  return {
    body: JSON.stringify({ keys: [key.jwk] }),
    headers: { "Signature-Input": `sig1=${params}`, Signature: `sig1=:${signature}:` },
  }
}
