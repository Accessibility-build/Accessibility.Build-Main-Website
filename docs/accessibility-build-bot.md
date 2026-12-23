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
- A monitored page (scope `"scheduled"`) obeys our group, else `*`. The file is read again before
  every daily check, and a refusal pauses monitoring at once. This replaced proof of ownership, so
  it must not be loosened: `lightCheck()` in `lib/monitoring/light-check.ts`.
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

Where: Cloudflare dashboard, **Application security > BotBase > Submission form**
(`https://dash.cloudflare.com/?to=/:account/application-security/botbase/form`). Status shows under
**Submission history**. Filled on 2026-12-07 with these values (the form's own fields):

| Field | Value |
|---|---|
| Bot name | AccessibilityBuildBot |
| Bot documentation URL | https://accessibility.build/bot |
| Operator | Accessibility.build (new operator) |
| Short description (max 120 chars) | Accessibility checker. Loads a page when a person asks, or daily while they monitor it, per robots.txt. Web Bot Auth. |
| Access type | Intermediary (every fetch is started by a visitor using our tools, or while a user of ours monitors that page; we run the software). Direct was rejected on 2026-12-07: "The access level in this submission doesn't match what the bot's documentation page describes." Access type cannot be edited after submitting; cancel and resubmit instead |
| Categories | SEO ("site auditing, and accessibility checks"), Agent (user-directed). The form has no separate Accessibility category |
| Content use | Immediate (content used to answer the current request only) |
| Identity attestation method | Web Bot Auth |
| Signature URL | https://accessibility.build/.well-known/http-message-signatures-directory |

**Page monitoring (added December 2026) changed the short description.** The form was filled in with
"Loads a page only when a person asks one of our tools to check it", which stopped being the whole
truth when monitoring shipped. Update the submission (or cancel and resubmit) with the description
above on the same day monitoring goes live. Nobody has to prove that they own a monitored page;
instead those visits obey robots.txt in full, `User-agent: *` included. See "Repeat visits" on `/bot`.

### Helping a site let us in

The steps (robots.txt, Cloudflare, any other firewall) are written once, in `lib/bot/allow.ts`, and
shown on `/bot#allow`, in the monitoring dashboard when a site keeps us out, and in the email that
says so. Check the Cloudflare names against its docs when they change.

If any of these stop being true (for example a tool starts keeping fetched content), update the
submission from Submission history and `/bot` together.

## Rotating the key

Generate a new key with `--force --write`, set it in Vercel, deploy. The key id changes, so the
directory changes; if Cloudflare registered the bot by key directory URL nothing else is needed,
otherwise update the submission. To overlap two keys during a rotation, extend
`signedKeyDirectory()` to publish both (one signature per key, as the directory draft requires).

## Keeping it verified

Cloudflare re-assigns or revokes verified status when the `/bot` description and observed
behaviour differ. When a tool starts fetching other people's pages, route it through `botFetch`,
`withRenderedPage` or `identifyPageAsBot`, and update `/bot` if what it does is new.
