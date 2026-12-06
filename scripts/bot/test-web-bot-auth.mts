/**
 * Checks AccessibilityBuildBot's Web Bot Auth signing and robots.txt handling, with Cloudflare's own
 * web-bot-auth library as the independent verifier.
 *
 *   npx tsx scripts/bot/test-web-bot-auth.mts          (needs web-bot-auth installed: npm i --no-save web-bot-auth)
 */
import assert from "node:assert/strict"
import { generateKeyPairSync, verify as edVerify, createPublicKey } from "node:crypto"
import { verify } from "web-bot-auth"
import { verifierFromJWK } from "web-bot-auth/crypto"
import { jwkThumbprint, signingKeyFrom, signedKeyDirectory, webBotAuthHeaders, REQUEST_TAG } from "../../lib/bot/web-bot-auth"
import { BOT_USER_AGENT, browserBotUserAgent } from "../../lib/bot/identity"
import { isAllowedByPolicy, parseRobotsTxt, policyFor } from "../../lib/bot/robots-txt"

let passed = 0
async function test(name: string, fn: () => unknown | Promise<unknown>) {
  try {
    await fn()
    passed += 1
    console.log(`ok   ${name}`)
  } catch (error) {
    console.error(`FAIL ${name}\n     ${error instanceof Error ? error.message : error}`)
    process.exitCode = 1
  }
}

const seed = (generateKeyPairSync("ed25519").privateKey.export({ format: "jwk" }) as { d: string }).d
const key = signingKeyFrom(seed)

await test("RFC 8037 A.3 thumbprint vector", () => {
  assert.equal(jwkThumbprint({ kty: "OKP", crv: "Ed25519", x: "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo" }), "kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k")
})

await test("PEM and base64url seed give the same key", () => {
  const { privateKey } = generateKeyPairSync("ed25519")
  const pem = privateKey.export({ format: "pem", type: "pkcs8" }).toString()
  const d = (privateKey.export({ format: "jwk" }) as { d: string }).d
  assert.equal(signingKeyFrom(pem).keyid, signingKeyFrom(d).keyid)
})

await test("request signature verifies with Cloudflare's web-bot-auth library", async () => {
  const url = "https://Example.COM:443/some/page?q=1"
  const headers = webBotAuthHeaders(url, { key })
  assert.match(headers["Signature-Input"], /tag="web-bot-auth"/)
  assert.equal(headers["Signature-Agent"], '"https://accessibility.build"')
  const verifier = await verifierFromJWK({ ...key.jwk })
  const result = await verify(new Request(url, { headers }), {
    resolver: (candidate) => {
      assert.equal(candidate.keyid, key.keyid)
      return verifier
    },
  })
  assert.equal(result.keyid, key.keyid)
  assert.equal(result.tag, REQUEST_TAG)
})

await test("signature for one host does not verify on another", async () => {
  const headers = webBotAuthHeaders("https://example.com/", { key })
  const verifier = await verifierFromJWK({ ...key.jwk })
  await assert.rejects(verify(new Request("https://evil.example/", { headers }), { resolver: () => verifier }))
})

await test("expired signature is rejected", async () => {
  const headers = webBotAuthHeaders("https://example.com/", { key, now: Math.floor(Date.now() / 1000) - 3600 })
  const verifier = await verifierFromJWK({ ...key.jwk })
  await assert.rejects(verify(new Request("https://example.com/", { headers }), { resolver: () => verifier }))
})

await test("no key configured means no headers", () => {
  delete process.env.WEB_BOT_AUTH_PRIVATE_KEY
  assert.deepEqual(webBotAuthHeaders("https://example.com/"), {})
})

await test("key directory is a JWKS with only public members, signed for the host", () => {
  const now = 1_800_000_000
  const directory = signedKeyDirectory("Accessibility.build", { key, now, nonce: "n" })
  assert.ok(directory)
  const body = JSON.parse(directory.body)
  assert.deepEqual(body, { keys: [{ kty: "OKP", crv: "Ed25519", x: key.jwk.x }] })
  const input = directory.headers["Signature-Input"].replace(/^sig1=/, "")
  assert.match(input, /^\("@authority";req\);created=1800000000;expires=1800086400;keyid=".+";alg="ed25519";nonce="n";tag="http-message-signatures-directory"$/)
  const base = `"@authority";req: accessibility.build\n"@signature-params": ${input}`
  const signature = Buffer.from(directory.headers.Signature.replace(/^sig1=:|:$/g, ""), "base64")
  const publicKey = createPublicKey({ key: { ...key.jwk }, format: "jwk" })
  assert.ok(edVerify(null, Buffer.from(base), publicKey, signature))
})

await test("user agents carry the token once", () => {
  assert.match(BOT_USER_AGENT, /AccessibilityBuildBot\/1\.0; \+https:\/\/accessibility\.build\/bot/)
  const ua = browserBotUserAgent("Mozilla/5.0 Chrome/143")
  assert.equal(browserBotUserAgent(ua), ua)
})

const robots = `
# comment
User-agent: Googlebot
Disallow: /

User-agent: *
Disallow: /private
Allow: /private/ok$
Crawl-delay: 3

User-agent: OtherBot
User-agent: accessibilitybuildbot/2.0
Disallow: /no-bots
Disallow: /*.pdf$
Allow: /no-bots/fine
`
const groups = parseRobotsTxt(robots)

await test("named group applies to requested pages, * does not", () => {
  const policy = policyFor(groups, "AccessibilityBuildBot", { wildcard: false })
  assert.equal(policy.source, "named")
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/no-bots/page")), false)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/no-bots/fine/a")), true)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/file.pdf")), false)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/file.pdf?x=1")), true)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/private")), true)
})

await test("without a named group, discovered pages follow * and Crawl-delay", () => {
  const onlyStar = parseRobotsTxt("User-agent: *\nDisallow: /private\nAllow: /private/ok$\nCrawl-delay: 3\n")
  assert.equal(policyFor(onlyStar, "AccessibilityBuildBot", { wildcard: false }).source, "none")
  const policy = policyFor(onlyStar, "AccessibilityBuildBot", { wildcard: true })
  assert.equal(policy.crawlDelay, 3)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/private/a")), false)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/private/ok")), true)
  assert.equal(isAllowedByPolicy(policy, new URL("https://x.test/robots.txt")), true)
})

await test("empty Disallow allows everything; Disallow / blocks everything", () => {
  assert.equal(isAllowedByPolicy(policyFor(parseRobotsTxt("User-agent: AccessibilityBuildBot\nDisallow:\n"), "AccessibilityBuildBot", { wildcard: false }), new URL("https://x.test/a")), true)
  assert.equal(isAllowedByPolicy(policyFor(parseRobotsTxt("User-agent: AccessibilityBuildBot\nDisallow: /\n"), "AccessibilityBuildBot", { wildcard: false }), new URL("https://x.test/a")), false)
})

console.log(`\n${passed} passed${process.exitCode ? ", some FAILED" : ""}`)
