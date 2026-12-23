// Synthetic DOM checks only: no browser, database, real account, payment, or network.
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createRequire } from "node:module"
import { build } from "esbuild"
import { JSDOM } from "jsdom"

const require = createRequire(import.meta.url)
const temporary = await mkdtemp(join(tmpdir(), "account-ui-"))
const dom = new JSDOM("<!doctype html><html lang='en'><head><title>Account checks</title></head><body><main id='mount'></main></body></html>", { url: "https://example.test/dashboard", pretendToBeVisual: true })
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "Event", "MouseEvent", "KeyboardEvent", "CustomEvent", "MutationObserver", "Node", "NodeFilter"]) globalThis[key] = dom.window[key]
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })
globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window)
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window)
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window)
globalThis.IS_REACT_ACT_ENVIRONMENT = true
process.env.NEXT_PUBLIC_PAGE_MONITORING = "on"
globalThis.fetch = async () => { throw new Error("Account UI checks must not make network requests") }
globalThis.__accountTest = { clerkProps: {}, user: { id: "synthetic-viewer", firstName: "Alex" }, dbUser: { metadata: {} }, stats: null, statsCalls: 0, failStats: false }
// Radix measures some controls; jsdom has no ResizeObserver.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

const fixtures = {
  "next/link": 'import {createElement,forwardRef} from "react"; export default forwardRef(function Link({href,children,prefetch,...rest},ref){return createElement("a",{...rest,href,ref},children)})',
  "next/navigation": 'export function redirect(destination){throw new Error("redirect:"+destination)} export function useRouter(){return {push(){},refresh(){}}} export function usePathname(){return globalThis.__accountTest.pathname||"/dashboard"}',
  "@clerk/nextjs/server": 'export const currentUser = async () => globalThis.__accountTest.user;',
  "@/lib/credits": 'export async function getUserStats(){const state=globalThis.__accountTest;state.statsCalls++;if(state.failStats)throw new Error("Synthetic account data failure");return state.stats;} export async function getUser(){return globalThis.__accountTest.dbUser}',
  "@clerk/nextjs": `import {createElement as h} from "react";
    function form(name,props){globalThis.__accountTest.clerkProps[name]=props;return h("div",{"data-clerk-form":name},h("h1",null,name==="SignIn"?"Sign in to Accessibility.build":"Create your account"),h("form",null,h("label",{htmlFor:"synthetic-email"},"Email address"),h("input",{id:"synthetic-email",type:"email",autoComplete:"email"}),h("button",{type:"submit"},"Continue")))}
    export const SignIn = props => form("SignIn",props);
    export const SignUp = props => form("SignUp",props);
    export const UserButton = props => {globalThis.__accountTest.clerkProps.UserButton=props;return h("button",{"aria-label":"Open account menu","data-user-button":""},"Account")};`,
}

try {
  await build({
    stdin: { resolveDir: process.cwd(), loader: "tsx", contents: `
      export { safeAuthRedirect } from "./lib/auth-redirect";
      export { default as SignInPage, metadata as signInMetadata } from "./app/sign-in/[[...sign-in]]/page";
      export { default as SignUpPage, metadata as signUpMetadata } from "./app/sign-up/[[...sign-up]]/page";
      export { default as DashboardPage, metadata as dashboardMetadata } from "./app/dashboard/page";
      export { DashboardView } from "./components/dashboard/dashboard-view";
      export { AccountHeader } from "./components/account/account-header";
      export { default as OnboardingPage } from "./app/onboarding/page";
      export { planDashboard, readDashboardProfile, dashboardPickSources, dashboardRoles, dashboardGoals } from "./lib/dashboard/personalise";
      export { getToolBySlug } from "./lib/tool-catalog";
      export { guideCategories } from "./lib/guides/catalog";
      export { serviceStartingPrices, formatServicePrice } from "./lib/service-pricing";
    ` }, bundle: true, platform: "node", format: "cjs", outfile: join(temporary, "account.cjs"), jsx: "automatic", logLevel: "silent",
    plugins: [{ name: "shared-react", setup(build) {
      build.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (args) => ({ path: require.resolve(args.path), external: true }))
    } }, { name: "account-fixtures", setup(build) {
      build.onResolve({ filter: /.*/ }, (args) => fixtures[args.path] ? { path: args.path, namespace: "fixture" } : undefined)
      build.onLoad({ filter: /.*/, namespace: "fixture" }, (args) => ({ contents: fixtures[args.path], loader: "js", resolveDir: process.cwd() }))
    } }],
  })
  const { act, createElement: h } = require("react")
  const { createRoot } = require("react-dom/client")
  const axe = require("axe-core")
  const {
    safeAuthRedirect, SignInPage, SignUpPage, DashboardPage, DashboardView, AccountHeader, signInMetadata, signUpMetadata, dashboardMetadata,
    OnboardingPage, planDashboard, readDashboardProfile, dashboardPickSources, dashboardRoles, dashboardGoals, getToolBySlug, guideCategories,
    serviceStartingPrices, formatServicePrice,
  } = require(join(temporary, "account.cjs"))
  const mount = document.getElementById("mount")
  let root = createRoot(mount)
  const failures = []
  const state = globalThis.__accountTest
  const pause = () => new Promise((resolve) => setTimeout(resolve, 0))
  async function render(node) { await act(async () => root.render(node)) }
  async function reset() {
    await act(async () => root.unmount())
    root = createRoot(mount)
    state.clerkProps = {}; state.statsCalls = 0; state.failStats = false; state.stats = null
    state.user = { id: "synthetic-viewer", firstName: "Alex" }; state.dbUser = { metadata: {} }
  }
  async function test(name, fn) {
    try { await fn(); console.log(`Passed: ${name}`) }
    catch (error) { failures.push(name); console.error(`FAILED: ${name}: ${error.stack}`) }
    finally { await reset() }
  }
  const byText = (selector, text) => [...mount.querySelectorAll(selector)].find((node) => node.textContent.trim() === text)
  async function selectTab(label) {
    const tab = byText('[role="tab"]', label)
    assert(tab, `Missing ${label} tab`)
    await act(async () => {
      tab.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }))
      tab.click(); await pause()
    })
    assert.equal(tab.getAttribute("aria-selected"), "true")
    return mount.querySelector('[role="tabpanel"][data-state="active"]')
  }
  async function structuralAxe() {
    const ids = [...mount.querySelectorAll("[id]")].map((node) => node.id)
    assert.equal(ids.length, new Set(ids).size, "Rendered identifiers must be unique")
    const result = await axe.run(mount, { runOnly: { type: "rule", values: ["aria-allowed-attr", "aria-valid-attr", "aria-valid-attr-value", "aria-required-attr", "aria-required-children", "aria-required-parent", "button-name", "link-name", "label", "duplicate-id-aria"] } })
    assert.deepEqual(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), [])
  }

  await test("auth redirects preserve local destinations and reject browser-normalized external paths", async () => {
    const good = ["/dashboard", "/courses/cpacc-crash-course/learn/practice?view=flashcards#review", "/account/downloads", "/billing/return?order=synthetic&next=%2Fdashboard", "/learn/caf%C3%A9", "/"]
    for (const value of good) assert.equal(safeAuthRedirect(value, "/fallback"), value)
    assert.equal(safeAuthRedirect([good[1], "https://other.test"], "/fallback"), good[1])
    const hostile = [undefined, [], "", "https://other.test", "javascript:alert(1)", "//other.test", "///other.test", "/\\other.test", "/\\\\other.test", "/path\\nested", "/\u0000host", "/\t/other.test", "/\n/other.test", "/\r/other.test", "/\u007fhost", " dashboard"]
    for (const value of hostile) assert.equal(safeAuthRedirect(value, "/fallback"), "/fallback", JSON.stringify(value))
    assert.equal(new URL("/\\other.test", "https://example.test").origin, "https://other.test", "The regression fixture must exercise URL separator normalization")
    assert.equal(safeAuthRedirect(["//other.test", "/dashboard"], "/fallback"), "/fallback")
  })

  await test("sign-in preserves Clerk paths and course return destinations across account switching", async () => {
    const destination = "/courses/cpacc-crash-course/learn/practice?view=flashcards#review"
    await render(await SignInPage({ searchParams: Promise.resolve({ redirect_url: destination }) }))
    const props = state.clerkProps.SignIn
    assert.equal(props.path, "/sign-in"); assert.equal(props.routing, "path")
    assert.equal(props.fallbackRedirectUrl, destination)
    assert.equal(props.signUpUrl, `/sign-up?redirect_url=${encodeURIComponent(destination)}`)
    assert.equal(mount.querySelectorAll("h1").length, 1, "Clerk owns the changing form heading")
    assert.match(mount.textContent, /email you used at checkout/)
    for (const href of ["/", "/privacy", "/terms", "/contact"]) assert(mount.querySelector(`a[href="${href}"]`))
    assert(!/(^|\s)hidden(\s|$)/.test(String(props.appearance.elements.headerTitle)), "Recovery and verification headings remain available")
    await structuralAxe()
    await render(await SignInPage({ searchParams: Promise.resolve({ redirect_url: "/\\other.test" }) }))
    assert.equal(state.clerkProps.SignIn.fallbackRedirectUrl, "/dashboard")
  })

  await test("sign-up preserves onboarding and the requested purchase or course destination", async () => {
    await render(await SignUpPage({}))
    assert.equal(state.clerkProps.SignUp.path, "/sign-up")
    assert.equal(state.clerkProps.SignUp.routing, "path")
    assert.equal(state.clerkProps.SignUp.fallbackRedirectUrl, "/onboarding")
    assert.equal(state.clerkProps.SignUp.signInUrl, "/sign-in?redirect_url=%2Fdashboard")
    const destination = "/account/downloads"
    await render(await SignUpPage({ searchParams: Promise.resolve({ redirect_url: [destination, "//other.test"] }) }))
    assert.equal(state.clerkProps.SignUp.fallbackRedirectUrl, `/onboarding?next=${encodeURIComponent(destination)}`)
    assert.equal(state.clerkProps.SignUp.signInUrl, `/sign-in?redirect_url=${encodeURIComponent(destination)}`)
    assert.equal(mount.querySelectorAll("h1").length, 1)
    assert.match(mount.textContent, /Welcome credits are included/)
    for (const metadata of [signInMetadata, signUpMetadata, dashboardMetadata]) assert.equal(metadata.robots.index, false)
    await structuralAxe()
  })

  await test("dashboard route protects data and renders unavailable instead of a false zero on failure", async () => {
    state.user = null
    await assert.rejects(() => DashboardPage(), /redirect:\/sign-in\?redirect_url=%2Fdashboard/)
    assert.equal(state.statsCalls, 0, "Signed-out requests never load account data")
    state.user = { id: "synthetic-viewer", firstName: "Alex" }; state.failStats = true
    const originalError = console.error
    let logged = false
    try { console.error = () => { logged = true }; await render(await DashboardPage()) }
    finally { console.error = originalError }
    assert(logged)
    assert.equal(mount.querySelector("[data-credit-balance]").textContent, "Unavailable")
    assert(mount.querySelector('[role="alert"] a[href="/dashboard"]'))
    assert.match(mount.textContent, /Your activity is unavailable/)
    assert.doesNotMatch(mount.textContent, /No tool activity yet|No credit activity yet/)
    for (const href of ["/tools/url-accessibility-auditor", "/account/downloads", "/billing", "/courses"]) assert(mount.querySelector(`a[href="${href}"]`), "Useful destinations survive data failure")
    await structuralAxe()
  })

  await test("a known zero balance and empty histories remain distinct from an account error", async () => {
    await render(h(DashboardView, { firstName: null, stats: { currentCredits: 0, recentTransactions: [], recentUsage: [] } }))
    assert.equal(mount.querySelector("h1").textContent, "Your dashboard")
    assert.equal(mount.querySelector("[data-credit-balance]").textContent, "0")
    assert.equal(mount.querySelector('[role="alert"]'), null)
    assert.equal(byText('[role="tab"]', "Tool activity").getAttribute("aria-selected"), "true")
    assert.match(mount.textContent, /No tool activity yet/)
    assert.match(mount.textContent, /Free tools are still available/)
    const history = await selectTab("Credit history")
    assert.match(history.textContent, /No credit activity yet/)
    await structuralAxe()
  })

  await test("activity and credit history retain truthful amounts, status, dates, and safe tool links", async () => {
    const createdAt = new Date("2026-11-17T08:00:00Z")
    const stats = {
      currentCredits: 10250,
      recentUsage: [
        { id: "usage-one", tool: "url_accessibility_auditor", success: true, creditsUsed: 5, createdAt },
        { id: "usage-two", tool: "contrast_checker", success: false, creditsUsed: 0, createdAt },
        { id: "usage-three", tool: "future_tool_name", success: true, creditsUsed: 1, createdAt },
      ],
      recentTransactions: [
        { id: "credit-one", description: "Synthetic credit purchase", type: "purchase", amount: 50, balanceAfter: 100, status: "completed", createdAt },
        { id: "credit-two", description: "Synthetic tool use", type: "usage", amount: -5, balanceAfter: 95, status: "completed", createdAt },
        { id: "credit-three", description: "Synthetic pending addition", type: "purchase", amount: 25, balanceAfter: 95, status: "pending", createdAt },
      ],
    }
    state.stats = stats
    await render(await DashboardPage())
    assert.equal(mount.querySelector("[data-credit-balance]").textContent, "10,250")
    assert.match(mount.querySelector("h1").textContent, /Welcome back, Alex/)
    let panel = mount.querySelector('[role="tabpanel"][data-state="active"]')
    assert.match(panel.textContent, /Completed/); assert.match(panel.textContent, /Failed/)
    assert.match(panel.textContent, /5 credits/); assert.match(panel.textContent, /0 credits/); assert.match(panel.textContent, /1 credit/)
    assert.match(panel.textContent, /Future Tool Name/)
    assert.equal(panel.querySelectorAll('a[aria-label^="Open "]').length, 2, "Unknown legacy tool names never invent destinations")
    assert.equal(panel.querySelector("time").dateTime, createdAt.toISOString())
    panel = await selectTab("Credit history")
    assert.match(panel.textContent, /\+50 credits/); assert.match(panel.textContent, /-5 credits/)
    assert.match(panel.textContent, /pending/i); assert.match(panel.textContent, /Balance: 95/)
    await structuralAxe()
  })

  await test("dashboard picks come from the catalogs and fill every slot for every answer", async () => {
    for (const slug of dashboardPickSources.tools) assert(getToolBySlug(slug), `Unknown tool slug: ${slug}`)
    const guides = new Set(guideCategories.flatMap((category) => category.guides.map((guide) => guide.href)))
    for (const href of dashboardPickSources.reading) assert(guides.has(href), `Guide not in the catalog: ${href}`)
    const routeExists = (href) => href.startsWith("/tools/") ? Boolean(getToolBySlug(href.slice("/tools/".length))) : existsSync(join(process.cwd(), "app", href, "page.tsx"))
    for (const start of dashboardPickSources.starts) {
      assert(routeExists(start.href), `Start action points nowhere: ${start.href}`)
      if (start.secondary) assert(routeExists(start.secondary.href), `Start link points nowhere: ${start.secondary.href}`)
    }
    // Every role with every non-empty set of goals: 6 roles by 63 sets.
    for (const role of dashboardRoles) for (let mask = 1; mask < 1 << dashboardGoals.length; mask++) {
      const goals = dashboardGoals.filter((_, index) => mask & (1 << index))
      const plan = planDashboard({ role, goals })
      const label = `${role} + ${goals.join(", ")}`
      const slugs = plan.tools.map((tool) => tool.slug)
      assert.equal(slugs.length, 6, label); assert.equal(new Set(slugs).size, 6, label)
      assert(!slugs.some((slug) => plan.start.href === `/tools/${slug}`), `The start tool is not listed twice: ${label}`)
      const reading = plan.reading.map((guide) => guide.href)
      assert.equal(reading.length, 3, label); assert.equal(new Set(reading).size, 3, label)
      assert.equal(Boolean(plan.service), goals.includes("service-support"), `A priced service only for people who asked: ${label}`)
      assert.equal(typeof plan.summary, "string", label)
    }
  })

  await test("dashboard start actions, summaries and services follow the answers", async () => {
    const start = (role, ...goals) => planDashboard({ role, goals }).start.href
    assert.equal(start("designer", "training"), "/tools/accessible-palette-studio")
    assert.equal(start("developer", "design-system"), "/tools/accessible-palette-studio")
    assert.equal(start("developer", "audit-existing-site", "design-system"), "/tools/url-accessibility-auditor")
    assert.equal(start("designer", "audit-existing-site"), "/tools/accessible-palette-studio")
    assert.equal(start("content", "training"), "/tools/pdf-accessibility-checker")
    assert.equal(start("other", "wcag-aa"), "/checklists/wcag-2-2")
    assert.equal(start("other", "training"), "/guides")
    assert.equal(start("other", "service-support"), "/tools/url-accessibility-auditor")
    const designer = planDashboard({ role: "designer", goals: ["design-system", "service-support"] })
    assert.equal(designer.summary, "Picked for your work as a designer.")
    assert.equal(designer.tools[0].slug, "contrast-checker", "The role leads the tool list")
    assert.equal(designer.service.href, "/services/design-reviews")
    assert(designer.service.label.includes(formatServicePrice(serviceStartingPrices.designReviews)), "Price comes from service pricing")
    const product = planDashboard({ role: "product", goals: ["service-support"] })
    assert.equal(product.service.href, "/services/accessibility-audits")
    assert(product.service.label.includes(formatServicePrice(serviceStartingPrices.audits)))
    assert.equal(planDashboard({ role: "other", goals: ["training"] }).summary, "Picked for the goals you chose.")
    const general = planDashboard(null)
    assert.equal(general.summary, null); assert.equal(general.service, null); assert.equal(general.reading.length, 0)
    assert.deepEqual(general.tools.map((tool) => tool.slug), ["contrast-checker", "alt-text-generator", "heading-analyzer"])
    assert.equal(general.start.href, "/tools/url-accessibility-auditor")
  })

  await test("saved onboarding answers are read strictly", async () => {
    for (const metadata of [null, undefined, "designer", [], {}, { onboardingCompleted: false, accessibilityRole: "designer", accessibilityGoals: ["training"] }, { onboardingCompleted: true, accessibilityRole: "astronaut" }, { onboardingCompleted: "true", accessibilityRole: "designer" }]) {
      assert.equal(readDashboardProfile(metadata), null, JSON.stringify(metadata))
    }
    assert.deepEqual(readDashboardProfile({ onboardingCompleted: true, accessibilityRole: "designer", accessibilityGoals: ["training", "nope", "training", 3] }), { role: "designer", goals: ["training"] })
    assert.deepEqual(readDashboardProfile({ onboardingCompleted: true, accessibilityRole: "content", accessibilityGoals: "documents" }), { role: "content", goals: [] })
  })

  await test("dashboard shows picked tools, reading and one service from saved answers", async () => {
    state.stats = { currentCredits: 5, recentTransactions: [], recentUsage: [], user: { metadata: { onboardingCompleted: true, accessibilityRole: "designer", accessibilityGoals: ["design-system", "service-support"] } } }
    await render(await DashboardPage())
    assert.equal(mount.querySelector("#start-check-heading").textContent, "Build a palette that passes")
    assert(mount.querySelector('a[href="/tools/accessible-palette-studio"]'))
    assert.equal(byText("a", "Change your answers")?.getAttribute("href"), "/onboarding?edit=1")
    assert.equal(mount.querySelector("#useful-tools-heading").textContent, "Tools for your work")
    assert.equal(mount.querySelectorAll('[aria-labelledby="useful-tools-heading"] a').length, 6)
    assert.equal(mount.querySelectorAll('[aria-labelledby="read-next-heading"] a').length, 3)
    assert(mount.querySelector('a[href="/services/design-reviews"]'), "The priced service appears for someone who asked")
    assert.ok(mount.querySelector("#personalise-heading") === null, "No prompt to answer for someone who has")
    await structuralAxe()
  })

  await test("dashboard without answers keeps the general page and offers the two questions", async () => {
    state.stats = { currentCredits: 5, recentTransactions: [], recentUsage: [], user: { metadata: { source: "clerk_bootstrap" } } }
    await render(await DashboardPage())
    assert.equal(mount.querySelector("#start-check-heading").textContent, "Check a website")
    assert(mount.querySelector('a[href="/onboarding?next=%2Fdashboard"]'))
    assert.equal(mount.querySelector("#useful-tools-heading").textContent, "Useful tools")
    assert.equal(mount.querySelectorAll('[aria-labelledby="useful-tools-heading"] a').length, 3)
    assert.ok(mount.querySelector("#read-next-heading") === null)
    assert.ok(mount.querySelector('a[href^="/services/"]') === null, "No service link without the goal")
    assert.ok(byText("a", "Change your answers") === undefined)
    await structuralAxe()
  })

  await test("onboarding sends people who answered on, unless they came to change their answers", async () => {
    state.user = null
    await assert.rejects(() => OnboardingPage({ searchParams: Promise.resolve({ edit: "1" }) }), /redirect:\/sign-in\?redirect_url=%2Fonboarding%3Fedit%3D1$/)
    await assert.rejects(() => OnboardingPage({ searchParams: Promise.resolve({}) }), /redirect:\/sign-in\?redirect_url=%2Fonboarding$/)
    await assert.rejects(() => OnboardingPage({ searchParams: Promise.resolve({ next: "/courses", edit: "1" }) }), /redirect:\/sign-in\?redirect_url=%2Fonboarding%3Fnext%3D%252Fcourses%26edit%3D1$/)
    state.user = { id: "synthetic-viewer", firstName: "Alex" }
    state.dbUser = { metadata: { onboardingCompleted: true, accessibilityRole: "designer", accessibilityGoals: ["training", "service-support"] } }
    await assert.rejects(() => OnboardingPage({ searchParams: Promise.resolve({}) }), /redirect:\/dashboard$/)
    await render(await OnboardingPage({ searchParams: Promise.resolve({ edit: "1" }) }))
    assert.equal(mount.querySelector("h1").textContent, "Change your answers")
    assert.equal(mount.querySelector("#role-designer")?.getAttribute("aria-checked"), "true", "The saved role is selected")
    assert.equal(byText("a", "Cancel")?.getAttribute("href"), "/dashboard")
    await structuralAxe()
    await reset()
    state.dbUser = { metadata: {} }
    await render(await OnboardingPage({ searchParams: Promise.resolve({ edit: "1" }) }))
    assert.equal(mount.querySelector("h1").textContent, "Welcome, Alex", "edit=1 changes nothing for someone who has not answered")
    assert(byText("a", "Skip setup"))
  })

  await test("compact account navigation retains an accessible account menu and clear destinations", async () => {
    await render(h(AccountHeader))
    assert(mount.querySelector('a[href="/"][aria-label="Accessibility.build home"]'))
    assert(mount.querySelector('a[href="/dashboard"][aria-current="page"]'))
    assert(mount.querySelector('nav[aria-label="Account navigation"] a[href="/tools"]'))
    assert(mount.querySelector('button[aria-label="Open account menu"]'))
    assert.equal(state.clerkProps.UserButton.afterSignOutUrl, "/")
    await structuralAxe()
    const current = () => [...mount.querySelectorAll("nav a[aria-current]")].map((link) => [link.getAttribute("href"), link.getAttribute("aria-current")])
    assert.deepEqual(current(), [["/dashboard", "page"]])
    state.pathname = "/dashboard/monitoring"
    await render(h(AccountHeader, { key: "home" }))
    assert.deepEqual(current(), [["/dashboard/monitoring", "page"]])
    state.pathname = "/dashboard/monitoring/new"
    await render(h(AccountHeader, { key: "new" }))
    assert.deepEqual(current(), [["/dashboard/monitoring", "true"]], "inside the section, not on its page")
    delete state.pathname
  })

  await test("page monitoring is not mentioned where it is switched off", async () => {
    const mentions = () => mount.querySelectorAll('a[href^="/dashboard/monitoring"]').length
    await render(h(AccountHeader))
    assert.equal(mentions(), 1)
    process.env.NEXT_PUBLIC_PAGE_MONITORING = "off"
    delete require.cache[require.resolve(join(temporary, "account.cjs"))]
    const off = require(join(temporary, "account.cjs"))
    await render(h(off.AccountHeader, { key: "off" }))
    assert.equal(mentions(), 0)
    assert(mount.querySelector('a[href="/dashboard"][aria-current="page"]'))
    process.env.NEXT_PUBLIC_PAGE_MONITORING = "on"
  })

  await act(async () => root.unmount())
  if (failures.length) throw new Error(`${failures.length} account UI check group(s) failed`)
  console.log("Account checks passed: redirect safety, auth routing, honest dashboard states, personalised picks for every role and goal, onboarding edits, history interaction, and structural accessibility. Clerk authentication, browser layout, contrast, and native screen-reader behavior are not exercised.")
} finally {
  dom.window.close()
  await rm(temporary, { recursive: true, force: true })
}
