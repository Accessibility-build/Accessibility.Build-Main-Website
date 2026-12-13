import { currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

export class AdminAccessError extends Error {
  statusCode: number

  constructor(message: string, statusCode: number) {
    super(message)
    this.name = 'AdminAccessError'
    this.statusCode = statusCode
  }
}

type ClerkUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>

/**
 * The address that decides admin access: the user's primary email, and only once Clerk has
 * verified it. The first address in the list is not necessarily the primary one, and an unverified
 * address proves nothing about who owns it (the same rule as lib/courses/access.ts). Returns the
 * address when it is on the ADMIN_EMAIL list, otherwise null.
 */
function adminEmailOf(user: ClerkUser): string | null {
  const primary = user.emailAddresses.find((address) => address.id === user.primaryEmailAddressId)
  if (!primary || primary.verification?.status !== 'verified') return null
  const email = primary.emailAddress.trim().toLowerCase()
  if (!email) return null
  const adminEmails = (process.env.ADMIN_EMAIL || '').split(',').map((entry) => entry.trim().toLowerCase()).filter(Boolean)
  return adminEmails.includes(email) ? email : null
}

/**
 * Check if the current user is an admin
 */
export async function isAdmin(): Promise<boolean> {
  const user = await currentUser()

  if (!user) {
    return false
  }

  return adminEmailOf(user) !== null
}

/**
 * Get current user if they are an admin, otherwise redirect
 */
export async function requireAdmin(returnTo = '/admin') {
  const user = await currentUser()
  
  if (!user) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(returnTo)}`)
  }

  if (!adminEmailOf(user)) {
    redirect('/')
  }

  return user
}

/**
 * Get current user if they are an admin, otherwise throw a typed API error.
 */
export async function requireAdminApi() {
  const user = await currentUser()

  if (!user) {
    throw new AdminAccessError('Authentication required', 401)
  }

  if (!adminEmailOf(user)) {
    throw new AdminAccessError('Admin access required', 403)
  }

  return user
}

/**
 * Get current admin user info
 */
export async function getCurrentAdmin() {
  const user = await currentUser()
  
  if (!user) {
    return null
  }

  const userEmail = adminEmailOf(user)

  if (!userEmail) {
    return null
  }

  return {
    id: user.id,
    email: userEmail,
    name: `${user.firstName} ${user.lastName}`.trim(),
    firstName: user.firstName,
    lastName: user.lastName,
    imageUrl: user.imageUrl
  }
} 
