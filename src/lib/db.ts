import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from '@db/schema'
import { env } from '@/lib/env'

// Lazy initialization — safe at build time (Next.js evaluates top-level
// module code during `next build` when env vars may not be present yet).
function createDb() {
  const pool = new Pool({ connectionString: env.DATABASE_URL, max: 5, allowExitOnIdle: true })
  return drizzle(pool, { schema })
}

let _db: ReturnType<typeof createDb> | null = null

export function getDb() {
  if (!_db) _db = createDb()
  return _db
}

// Convenience re-export of schema types
export * from '@db/schema'
