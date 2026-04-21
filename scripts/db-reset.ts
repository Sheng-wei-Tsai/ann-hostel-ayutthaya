// Drops all application tables, re-runs migrations via drizzle-kit, then re-seeds.
// For dev only — never run against production.

import { spawnSync } from 'child_process'
import { neon } from '@neondatabase/serverless'

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set')
  process.exit(1)
}

const sql = neon(DATABASE_URL)

function run(cmd: string, args: string[]) {
  const result = spawnSync(cmd, args, { stdio: 'inherit', shell: false })
  if (result.status !== 0) {
    console.error(`❌ Command failed: ${cmd} ${args.join(' ')}`)
    process.exit(result.status ?? 1)
  }
}

async function reset() {
  console.log('⚠️  Resetting database — all data will be lost!\n')

  // Drop all tables in dependency order
  await sql`DROP TABLE IF EXISTS audit_log CASCADE`
  await sql`DROP TABLE IF EXISTS tour_bookings CASCADE`
  await sql`DROP TABLE IF EXISTS lockbox_codes CASCADE`
  await sql`DROP TABLE IF EXISTS reservation_beds CASCADE`
  await sql`DROP TABLE IF EXISTS reservations CASCADE`
  await sql`DROP TABLE IF EXISTS guests CASCADE`
  await sql`DROP TABLE IF EXISTS blackouts CASCADE`
  await sql`DROP TABLE IF EXISTS beds CASCADE`
  await sql`DROP TABLE IF EXISTS tours CASCADE`
  await sql`DROP TABLE IF EXISTS rooms CASCADE`
  await sql`DROP TABLE IF EXISTS admin_users CASCADE`
  await sql`DROP TABLE IF EXISTS __drizzle_migrations CASCADE`

  // Drop all enums
  await sql`DROP TYPE IF EXISTS gender CASCADE`
  await sql`DROP TYPE IF EXISTS bed_status CASCADE`
  await sql`DROP TYPE IF EXISTS reservation_status CASCADE`
  await sql`DROP TYPE IF EXISTS locale CASCADE`
  await sql`DROP TYPE IF EXISTS tour_booking_status CASCADE`
  await sql`DROP TYPE IF EXISTS email_status CASCADE`

  console.log('✓ Tables and enums dropped')

  // Re-apply migrations (same as pnpm db:migrate)
  run('pnpm', ['drizzle-kit', 'migrate'])
  console.log('✓ Migrations applied')

  // Re-seed (same as pnpm db:seed)
  run('tsx', ['db/seed.ts'])

  console.log('\n✅ Database reset complete')
}

reset().catch((err) => {
  console.error('❌ Reset failed:', err)
  process.exit(1)
})
