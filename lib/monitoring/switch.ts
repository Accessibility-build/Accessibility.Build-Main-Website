/**
 * Whether page monitoring is on. It is off until CRON_SECRET is set, because without that no page
 * would ever be checked, and because its tables (drizzle/0024_page_monitors.sql) must exist first.
 * While it is off, nothing mentions it, its screens answer 404 and its tables are never read.
 *
 * To turn it on: apply the migration, then set CRON_SECRET on Vercel, then redeploy. next.config.mjs
 * turns the secret into this yes or no at build time; the secret itself never reaches the browser.
 */
export const MONITORING_ON = process.env.NEXT_PUBLIC_PAGE_MONITORING === "on"
