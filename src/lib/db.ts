import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '@db/schema'
import { env } from '@/lib/env'

// Lazy initialization — safe at build time (Next.js evaluates top-level
// module code during `next build` when env vars may not be present yet).
// Do NOT call neon() at module top-level.
function createDb() {
  const sql = neon(env.DATABASE_URL)
  return drizzle(sql, { schema })
}

let _db: ReturnType<typeof createDb> | null = null

export function getDb() {
  if (!_db) _db = createDb()
  return _db
}

// Convenience re-export of schema types
export * from '@db/schema'
