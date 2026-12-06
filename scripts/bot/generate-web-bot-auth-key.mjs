#!/usr/bin/env node
/**
 * Creates the Ed25519 key AccessibilityBuildBot signs its requests with (Web Bot Auth).
 *
 *   node scripts/bot/generate-web-bot-auth-key.mjs            prints the public key and key id only
 *   node scripts/bot/generate-web-bot-auth-key.mjs --write    also stores the private key in .env.local
 *   node scripts/bot/generate-web-bot-auth-key.mjs --print    also prints the private key (for pasting into Vercel)
 *
 * The private key goes in WEB_BOT_AUTH_PRIVATE_KEY (Vercel: Production, plus Preview if previews
 * should sign). Never commit it. Rotating it means a new key id: publish the new directory, then
 * tell Cloudflare if the bot was registered by key.
 */
import { createHash, generateKeyPairSync } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const args = new Set(process.argv.slice(2))
const { privateKey, publicKey } = generateKeyPairSync("ed25519")
const priv = privateKey.export({ format: "jwk" })
const pub = publicKey.export({ format: "jwk" })
const keyid = createHash("sha256").update(JSON.stringify({ crv: pub.crv, kty: pub.kty, x: pub.x })).digest("base64url")

console.log(`Public key (JWK x): ${pub.x}`)
console.log(`Key id (RFC 7638 thumbprint): ${keyid}`)

if (args.has("--write")) {
  const envPath = resolve(process.cwd(), ".env.local")
  const current = existsSync(envPath) ? readFileSync(envPath, "utf8") : ""
  if (/^WEB_BOT_AUTH_PRIVATE_KEY=/m.test(current) && !args.has("--force")) {
    console.error(".env.local already has WEB_BOT_AUTH_PRIVATE_KEY. Pass --force to replace it.")
    process.exit(1)
  }
  const line = `WEB_BOT_AUTH_PRIVATE_KEY=${priv.d}`
  const next = /^WEB_BOT_AUTH_PRIVATE_KEY=.*$/m.test(current)
    ? current.replace(/^WEB_BOT_AUTH_PRIVATE_KEY=.*$/m, line)
    : `${current}${current && !current.endsWith("\n") ? "\n" : ""}\n# AccessibilityBuildBot Web Bot Auth signing key (scripts/bot/generate-web-bot-auth-key.mjs)\n${line}\n`
  writeFileSync(envPath, next)
  console.log(`Stored WEB_BOT_AUTH_PRIVATE_KEY in ${envPath}`)
}
if (args.has("--print")) console.log(`WEB_BOT_AUTH_PRIVATE_KEY=${priv.d}`)
if (!args.has("--write") && !args.has("--print")) console.log("Nothing stored. Run again with --write or --print to keep a key.")
