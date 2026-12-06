# AccessibilityBuildBot and Cloudflare verification

Every request our tools make to someone else's site goes out as **AccessibilityBuildBot**, with a
Web Bot Auth signature Cloudflare can check. This page covers how it works, how to put it live, and
what to enter in Cloudflare's bot submission form.

## What is in the code

| Piece | Where |
|---|---|
| Name, version, user agents, info URL | `lib/bot/identity.ts` |
| Ed25519 signing (RFC 9421), key directory signing, RFC 7638 key id | `lib/bot/web-bot-auth.ts` |
| robots.txt parser (RFC 9309, plus Crawl-delay) | `lib/bot/robots-txt.ts` |
| `botFetch`, `botHeaders`, `assertRobotsAllow` (signed fetch, per-hop re-signing, robots cache) | `lib/bot/fetch.ts` |
| `identifyPageAsBot` for tools with their own Puppeteer page | `lib/bot/page.ts` |
| Key directory | `app/.well-known/http-message-signatures-directory/route.ts` |
| Public description for site owners and Cloudflare reviewers | `app/bot/page.tsx` (`/bot`) |
| Key generator | `scripts/bot/generate-web-bot-auth-key.mjs` |
| Tests (verified with Cloudflare's own `web-bot-auth` library) | `scripts/bot/test-web-bot-auth.mts` |

Callers: `lib/render/browser.ts` (URL auditor, free scan, vision, screen reader, focus order, alt
text checker, dark mode, readability rendering), the overlay detector, the mobile checker, and the
plain fetches of the readability checker, heading analyzer, statement checker, scope checker and alt
text generator. Our own pages rendered to PDF (certificates, toolkit) are not bot traffic and are
not signed.

Each request carries:

```
User-Agent: ... (compatible; AccessibilityBuildBot/1.0; +https://accessibility.build/bot)
Signature-Agent: "https://accessibility.build"
Signature-Input: sig1=("@authority" "signature-agent");created=...;expires=...;keyid="...";alg="ed25519";nonce="...";tag="web-bot-auth"
Signature: sig1=:...:
```

Signatures last 60 seconds. The directory response is signed with
`("@authority";req)` and `tag="http-message-signatures-directory"`, valid 24 hours, CDN-cached 1 hour.

### robots.txt policy (must match `/bot`)

- A page a person typed into a tool obeys only groups naming `AccessibilityBuildBot`.
- Pages the scope checker discovers obey our group, else `*`, and Crawl-delay (capped at 10 s).
- Missing or unreachable robots.txt means go ahead.

If Cloudflare's reviewers insist that requested pages also obey `*`, flip it in one place:
`robotsPolicy()` in `lib/bot/fetch.ts`, and update the robots section of `/bot`.

## Going live

1. **Key.** `node scripts/bot/generate-web-bot-auth-key.mjs --write` stores a key in `.env.local`
   (already done on the owner's Mac on 2026-12-07; key id `mDghTzK32VwoQ3LV_NLR3W7ma1wWOe575dIKcnz6Y9E`).
   Put the same value in Vercel as `WEB_BOT_AUTH_PRIVATE_KEY` for **Production** (Preview too only if
   previews should sign). Never commit it.
2. **Deploy** the code.
3. **Check the directory is live:**
   `curl -sD - https://accessibility.build/.well-known/http-message-signatures-directory`
   must return 200, `content-type: application/http-message-signatures-directory+json`, a
   `signature-input` with `tag="http-message-signatures-directory"`, and one Ed25519 key.
   Optional: Cloudflare's validator, `cargo install http-signature-directory`, run against that URL.
4. **Check Cloudflare reads our signatures:** a signed request to
   `https://crawltest.com/cdn-cgi/web-bot-auth` answers **401** ("unknown public key") before
   approval and **200** after. Unsigned answers 400. (Tested locally on 2026-12-07: 400 unsigned,
   401 signed.)
5. **Submit the form** (below). Status shows under Submission history: Waiting For Review,
   Accepted, Rejected.
6. After acceptance, step 4 returns 200.

## Cloudflare submission form

Where: Cloudflare dashboard, **Manage Account > Configurations > Bot Submission Form**. Newer
docs call the same thing the BotBase submission form
(`https://dash.cloudflare.com/?to=/:account/application-security/botbase/form`). Cloudflare's
BotBase page says BotBase is for Enterprise Bot Management customers; if the form is missing on our
plan, use Cloudflare's public verified-bot request route from the verified bots docs instead.

| Field | Value |
|---|---|
| Bot name | AccessibilityBuildBot |
| Operator | Accessibility.build |
| Category | Accessibility ("Scans websites to identify their accessibility"). Behaviour, if asked: Agent (user-directed); the scope checker is site auditing |
| Access | Direct (we are the only operator; visitors only choose the URL) |
| Documentation URL | https://accessibility.build/bot |
| User agent / match pattern | `AccessibilityBuildBot/` (token appears in every request; the browser form appends it to a HeadlessChrome UA) |
| Verification method | Request Signature (Web Bot Auth) |
| Validation instructions / key directory | https://accessibility.build/.well-known/http-message-signatures-directory |
| Signature-Agent | `"https://accessibility.build"` |
| IP ranges | None: runs on Vercel serverless with no fixed egress |
| robots.txt | Obeys groups naming AccessibilityBuildBot; crawler-discovered pages also obey `*` and Crawl-delay |
| Contact | contact@accessibility.build |

## Rotating the key

Generate a new key with `--force --write`, set it in Vercel, deploy. The key id changes, so the
directory changes; if Cloudflare registered the bot by key directory URL nothing else is needed,
otherwise update the submission. To overlap two keys during a rotation, extend
`signedKeyDirectory()` to publish both (one signature per key, as the directory draft requires).

## Keeping it verified

Cloudflare re-assigns or revokes verified status when the `/bot` description and observed
behaviour differ. When a tool starts fetching other people's pages, route it through `botFetch`,
`withRenderedPage` or `identifyPageAsBot`, and update `/bot` if what it does is new.
