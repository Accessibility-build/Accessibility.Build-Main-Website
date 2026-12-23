import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Old blog posts consolidated into stronger pages; also filtered from the sitemap and blog index.
const retiredBlogPosts = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'lib/retired-blog-posts.json'), 'utf8'),
).redirects

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    // Page monitoring is on only where its job can run: see lib/monitoring/switch.ts.
    env: { NEXT_PUBLIC_PAGE_MONITORING: process.env.CRON_SECRET ? 'on' : 'off' },
    logging: {
        browserToTerminal: true,
    },
    turbopack: {
        root: __dirname,
    },
    images: {
        // Only the hosts the site actually loads through next/image. A '**'
        // wildcard turned the optimiser into an open image proxy for any origin.
        remotePatterns: [
            { protocol: 'https', hostname: 'cdn.sanity.io' },
            { protocol: 'https', hostname: 'img.clerk.com' },
            { protocol: 'https', hostname: 'images.clerk.dev' },
        ],
        formats: ['image/webp', 'image/avif'],
        deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    },
    // @axe-core/puppeteer must stay external too: it finds axe-core at runtime with
    // require.resolve('axe-core') and reads axe.js from disk. Bundled, that call is
    // invisible to file tracing, axe-core never ships, and every scan fails in
    // production with "Cannot find module 'axe-core'" (seen 2026-11-18).
    serverExternalPackages: ['razorpay', 'puppeteer-core', '@sparticuz/chromium-min', 'puppeteer', 'axe-core', '@axe-core/puppeteer', 'pdfjs-dist', '@sanity/client', 'get-it'],
    outputFileTracingIncludes: {
        // The assistant reads its search index from disk at runtime; make sure the file ships
        // with that function.
        '/api/assistant': ['./lib/assistant/site-index.json'],
        // The site search index is built from the same file.
        '/search-index.json': ['./lib/assistant/site-index.json'],
        // Belt and braces for the axe-core source read from disk by @axe-core/puppeteer
        // (URL auditor and mobile checker server actions, overlay detector route, page monitoring).
        '/tools/**': ['./node_modules/axe-core/axe.js', './node_modules/axe-core/axe.min.js', './node_modules/axe-core/package.json'],
        '/api/tools/**': ['./node_modules/axe-core/axe.js', './node_modules/axe-core/axe.min.js', './node_modules/axe-core/package.json'],
        '/api/cron/monitors': ['./node_modules/axe-core/axe.js', './node_modules/axe-core/axe.min.js', './node_modules/axe-core/package.json'],
    },
    compress: true,
    poweredByHeader: false,
    // Required so the PostHog reverse proxy under /ingest/ receives trailing-slash
    // API paths untouched. proxy.ts re-creates the trailing-slash 308 for every
    // other path, so pages are not served at two URLs.
    skipTrailingSlashRedirect: true,
    async rewrites() {
        return [
            {
                source: '/ingest/static/:path*',
                destination: 'https://us-assets.i.posthog.com/static/:path*',
            },
            {
                source: '/ingest/array/:path*',
                destination: 'https://us-assets.i.posthog.com/array/:path*',
            },
            {
                source: '/ingest/:path*',
                destination: 'https://us.i.posthog.com/:path*',
            },
        ]
    },
    async redirects() {
        return [...Object.entries(retiredBlogPosts).map(([slug, destination]) => ({
            source: `/blog/${slug}`,
            destination,
            permanent: true,
        })), {
            // The CPACC course moved out of Templates (2026-11-11).
            source: '/templates/cpacc-crash-course',
            destination: '/courses/cpacc-crash-course',
            permanent: true,
        }, {
            // Canonical host is the apex, accessibility.build. Search Console
            // (Aug 2026) showed 12 paths indexed on BOTH hosts, splitting ~32k
            // impressions, because www redirected with a 307 TEMPORARY, which
            // tells Google not to consolidate the two.
            //
            // RESOLVED 2026-08-13: the www.accessibility.build domain redirect
            // was set to 308 Permanent in the Vercel dashboard, and verified
            // live (308, single hop, path and query preserved, apex serves 200
            // with no loop, sitemap and canonicals apex-only).
            //
            // This rule does not normally fire: the redirect is issued by Vercel
            // at the edge (response has `server: Vercel`, `content-type:
            // text/plain`, and no Next.js headers), so the request never reaches
            // the app. Keep it as defence in depth, so that if www is ever
            // re-added as an alias that serves the app rather than as an edge
            // redirect, the app still canonicalises permanently instead of
            // serving duplicate content on both hosts.
            source: '/:path*',
            has: [{ type: 'host', value: 'www.accessibility.build' }],
            destination: 'https://accessibility.build/:path*',
            permanent: true,
        }, {
            source: '/case-studies',
            destination: '/services',
            permanent: true,
        }, {
            source: '/case-studies/:slug*',
            destination: '/services',
            permanent: true,
        }, {
            // Google has been crawling this 404 since at least Jul 2026 and we
            // rank for "contrast checker" queries — send that equity to the
            // real tool instead of dropping it. The page lives at
            // /tools/contrast-checker.
            source: '/tools/color-contrast-checker',
            destination: '/tools/contrast-checker',
            permanent: true,
        }, {
            source: '/resources/tools',
            destination: '/tools',
            permanent: true,
        }, {
            source: '/support',
            destination: '/contact',
            permanent: true,
        }]
        // Deliberately NOT redirected: /old-home, /new-home, /offer, /fr,
        // /bad/keyboard, /issues*, /statements/*, /media/*.vtt. These never had
        // a real equivalent, so 404 is the correct answer — redirecting them to
        // the homepage would just create soft 404s.
    },
    async headers() {
        return [{
            source: '/(.*)',
            headers: [{
                    key: 'X-DNS-Prefetch-Control',
                    value: 'on'
                },
                {
                    key: 'Strict-Transport-Security',
                    value: 'max-age=63072000; includeSubDomains; preload'
                },
                {
                    key: 'X-Content-Type-Options',
                    value: 'nosniff'
                },
                {
                    // Disables browser features the site never uses. (The
                    // deprecated X-XSS-Protection header used to sit here; modern
                    // browsers ignore it and it could enable filter-based attacks.)
                    key: 'Permissions-Policy',
                    value: 'camera=(), microphone=(), geolocation=(), usb=(), interest-cohort=()'
                },
                {
                    // Must match the `referrer` value in app/layout.tsx metadata.
                    key: 'Referrer-Policy',
                    value: 'strict-origin-when-cross-origin'
                },
                {
                    // allow-popups keeps Clerk and payment popups working.
                    key: 'Cross-Origin-Opener-Policy',
                    value: 'same-origin-allow-popups'
                },
                {
                    // Report-only: logs what an enforced policy would block and
                    // blocks nothing. Enforce after reviewing real-browser reports.
                    key: 'Content-Security-Policy-Report-Only',
                    value: [
                        "default-src 'self'",
                        "script-src 'self' 'unsafe-inline' https://*.clerk.accounts.dev https://clerk.accessibility.build https://docaccessible.com https://va.vercel-scripts.com https://www.googletagmanager.com https://checkout.razorpay.com https://js.stripe.com",
                        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                        "img-src 'self' data: blob: https:",
                        "font-src 'self' data: https://fonts.gstatic.com",
                        "media-src 'self' https:",
                        "connect-src 'self' https: wss:",
                        "frame-src 'self' https://js.stripe.com https://*.stripe.com https://api.razorpay.com https://checkout.razorpay.com https://*.clerk.accounts.dev https://clerk.accessibility.build https://challenges.cloudflare.com https://www.youtube-nocookie.com",
                        "worker-src 'self' blob:",
                        "object-src 'none'",
                        "base-uri 'self'",
                        "form-action 'self' https:"
                    ].join('; ')
                }
            ]
        }, {
            // No other site may frame our pages, except the widgets under
            // /embed/, which exist to be iframed elsewhere. A later rule cannot
            // unset a header, so the exclusion has to live in the source pattern.
            source: '/((?!embed/).*)',
            headers: [{
                key: 'X-Frame-Options',
                value: 'SAMEORIGIN'
            }]
        }, {
            // Build assets must stay FETCHABLE. robots.txt allows /_next/static/
            // on purpose so crawlers can render the site, and Googlebot loads
            // subresources for rendering regardless of this header. But fetchable
            // also made every hashed chunk an indexing candidate: Search Console
            // (Sept 2026) listed 133 /_next/static/ URLs under "Crawled -
            // currently not indexed", 68% of that report, burying the 22 real
            // pages in it. Vercel Skew Protection multiplies the count further by
            // appending ?dpl=<deploymentId>, so one chunk hash appears once per
            // deployment. noindex keeps them renderable and out of the index.
            // Same approach /api/og already takes for OG images.
            source: '/_next/static/:path*',
            headers: [{
                key: 'X-Robots-Tag',
                value: 'noindex'
            }]
        }, {
            // A PWA manifest is machine configuration, not a page.
            source: '/manifest.webmanifest',
            headers: [{
                key: 'X-Robots-Tag',
                value: 'noindex'
            }]
        }, {
            // The Atom feed duplicates /feed.xml in another format and is only
            // referenced as rel="alternate". feed.xml is deliberately left
            // indexable: robots.txt submits it as a sitemap, and Google accepts
            // RSS as a sitemap format.
            source: '/atom.xml',
            headers: [{
                key: 'X-Robots-Tag',
                value: 'noindex'
            }]
        }, {
            // Download files behind /procurement, not pages of their own. The
            // three .md files were competing with /procurement for the same
            // content. Desktop updater files are machine-read. The sample audit
            // report PDF at /downloads/ is left indexable on purpose.
            source: '/downloads/:dir(procurement|desktop)/:path*',
            headers: [{
                key: 'X-Robots-Tag',
                value: 'noindex'
            }]
        }]
    },
}

export default nextConfig
