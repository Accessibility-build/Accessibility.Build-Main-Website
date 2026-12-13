import { drizzle } from 'drizzle-orm/postgres-js'
import * as schema from './schema'
import postgres from 'postgres'

// Database connection configuration
const DB_CONNECTION_TIMEOUT = 10 // 10 seconds (postgres.js uses seconds, not ms)
const DB_POOL_SIZE = process.env.NODE_ENV === 'production' ? 3 : 5 // Keep low for serverless

// Connection options with proper pooling and timeouts
const connectionOptions = {
  prepare: false, // Disable prefetch as it's not supported for "Transaction" pool mode
  max: DB_POOL_SIZE, // Connection pool size
  idle_timeout: 20, // Close idle connections after 20 seconds
  connect_timeout: DB_CONNECTION_TIMEOUT,
  max_lifetime: 60 * 30, // Max connection lifetime of 30 minutes
  max_pipeline: 1000, // Maximum number of queued queries
}

// Export the database instance for direct use
if (!process.env.DATABASE_URL) {
  console.error('[db] FATAL: DATABASE_URL is not set — all DB queries will fail', JSON.stringify({
    region: process.env.VERCEL_REGION || process.env.AWS_REGION || 'unknown',
    nodeEnv: process.env.NODE_ENV,
  }))
}
const client = postgres(process.env.DATABASE_URL!, connectionOptions)
export const db = drizzle(client, { schema })

// Graceful shutdown
export async function closeDatabase() {
  await client.end()
}

export * from './schema' 