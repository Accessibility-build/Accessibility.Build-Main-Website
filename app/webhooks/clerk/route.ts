export { GET, POST } from '@/app/api/webhooks/clerk/route'

export const runtime = 'nodejs'
// The handler waits for the welcome email. vercel.json only raises the limit for app/api/**.
export const maxDuration = 60
