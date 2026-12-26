// Integration test database fixture.
// Creates a fresh pg-mem in-memory Postgres, runs the Drizzle schema,
// and returns a fully-typed db instance. Each test file should call
// createTestDb() in beforeEach to start with a clean slate.

import { newDb, DataType } from 'pg-mem'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'
import * as schema from '@db/schema'

export type TestDb = ReturnType<typeof drizzle<typeof schema>>

export async function createTestDb(): Promise<TestDb> {
  const mem = newDb()

  // pg-mem doesn't support all Postgres features; patch what we need
  mem.public.registerFunction({
    name: 'gen_random_uuid',
    returns: DataType.text,
    implementation: () => crypto.randomUUID(),
  })

  // Wrap pg-mem's Client to shim two features pg-mem doesn't support:
  //   - rowMode: 'array'   (drizzle-orm/node-postgres uses this for all typed SELECTs)
  //   - types.getTypeParser (drizzle custom type parser)
  // Strategy: strip these options, run the query, then:
  //   1. Convert Date objects → strings (matching Drizzle's getTypeParser behavior)
  //      - Midnight UTC (DATE columns): 'YYYY-MM-DD'
  //      - Other times (TIMESTAMPTZ columns): full ISO string
  //   2. For rowMode:'array' queries: also convert object rows → value arrays
  // pg-mem preserves SELECT column order in object key order, so Object.values() is safe.
  const { Client: PgMemClient } = mem.adapters.createPg()
  const rawClient = new PgMemClient()
  rawClient.connect()

  function normalizeDates(row: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(row)) {
      if (v instanceof Date) {
        // DATE columns have exactly midnight UTC; TIMESTAMPTZ will have actual time
        const isMidnightUtc =
          v.getUTCHours() === 0 && v.getUTCMinutes() === 0 && v.getUTCSeconds() === 0 && v.getUTCMilliseconds() === 0
        out[k] = isMidnightUtc ? v.toISOString().slice(0, 10) : v.toISOString()
      } else {
        out[k] = v
      }
    }
    return out
  }

  const client = new Proxy(rawClient, {
    get(target, prop) {
      if (prop !== 'query') return (target as Record<string | symbol, unknown>)[prop]
      return (config: Record<string, unknown>, params?: unknown[]) => {
        if (typeof config === 'object' && config !== null) {
          const { rowMode, types: _types, ...rest } = config as {
            rowMode?: string
            types?: unknown
            [k: string]: unknown
          }
          if (rowMode === 'array') {
            return (target.query as Function)(rest, params).then(
              (result: { rows: Record<string, unknown>[] }) => ({
                ...result,
                rows: result.rows.map((row) => Object.values(normalizeDates(row))),
              })
            )
          }
          return (target.query as Function)({ ...rest }, params).then(
            (result: { rows: Record<string, unknown>[] }) => ({
              ...result,
              rows: result.rows.map(normalizeDates),
            })
          )
        }
        return (target.query as Function)(config, params)
      }
    },
  })

  const db = drizzle(
    client as unknown as InstanceType<ReturnType<typeof mem.adapters.createPg>['Client']>,
    { schema }
  )

  // pg-mem has incomplete enum support — use TEXT for enum columns.
  // Column names and values are identical to production; constraints are enforced at the app layer.

  // Core tables
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rooms (
      id SERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      gender TEXT NOT NULL,
      bed_count INTEGER NOT NULL DEFAULT 4,
      price_thb INTEGER NOT NULL DEFAULT 350,
      description_en TEXT NOT NULL DEFAULT '',
      description_th TEXT NOT NULL DEFAULT '',
      description_zh TEXT NOT NULL DEFAULT '',
      amenities_en TEXT[] NOT NULL DEFAULT '{}',
      amenities_th TEXT[] NOT NULL DEFAULT '{}',
      amenities_zh TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS beds (
      id SERIAL PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES rooms(id),
      label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(room_id, label)
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS guest_accounts (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT,
      country TEXT,
      gender TEXT,
      id_document_last4 TEXT,
      marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
      last_login_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS guests (
      id SERIAL PRIMARY KEY,
      account_id INTEGER REFERENCES guest_accounts(id),
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      country TEXT,
      gender TEXT NOT NULL,
      id_document_last4 TEXT,
      marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS saved_flights (
      id SERIAL PRIMARY KEY,
      account_id INTEGER NOT NULL REFERENCES guest_accounts(id) ON DELETE CASCADE,
      flight_number TEXT NOT NULL,
      arrival_airport TEXT NOT NULL,
      arrival_date DATE NOT NULL,
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(account_id, flight_number, arrival_date)
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reservations (
      id SERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      guest_id INTEGER NOT NULL REFERENCES guests(id),
      status TEXT NOT NULL DEFAULT 'pending',
      check_in DATE NOT NULL,
      check_out DATE NOT NULL,
      nightly_rate_thb INTEGER NOT NULL DEFAULT 350,
      total_thb INTEGER NOT NULL,
      deposit_thb INTEGER NOT NULL DEFAULT 0,
      email_status TEXT NOT NULL DEFAULT 'pending',
      email_kind TEXT,
      owner_email_status TEXT NOT NULL DEFAULT 'pending',
      locale TEXT NOT NULL DEFAULT 'en',
      notes TEXT,
      pending_expires_at TIMESTAMPTZ,
      confirmed_at TIMESTAMPTZ,
      cancelled_at TIMESTAMPTZ,
      checked_in_at TIMESTAMPTZ,
      checked_out_at TIMESTAMPTZ,
      owner_decision_at TIMESTAMPTZ,
      owner_decision_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reservation_beds (
      id SERIAL PRIMARY KEY,
      reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
      bed_id INTEGER NOT NULL REFERENCES beds(id),
      night DATE NOT NULL,
      UNIQUE(bed_id, night)
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS lockbox_codes (
      id SERIAL PRIMARY KEY,
      bed_id INTEGER NOT NULL REFERENCES beds(id),
      code TEXT NOT NULL,
      reservation_id INTEGER REFERENCES reservations(id),
      assigned_at TIMESTAMPTZ,
      released_at TIMESTAMPTZ
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS blackouts (
      id SERIAL PRIMARY KEY,
      bed_id INTEGER NOT NULL REFERENCES beds(id),
      starts_on DATE NOT NULL,
      ends_on DATE NOT NULL,
      reason TEXT,
      created_by TEXT NOT NULL DEFAULT 'admin',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS tours (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title_en TEXT NOT NULL,
      title_th TEXT NOT NULL DEFAULT '',
      title_zh TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      description_th TEXT NOT NULL DEFAULT '',
      description_zh TEXT NOT NULL DEFAULT '',
      duration_min INTEGER NOT NULL,
      price_thb INTEGER NOT NULL,
      max_pax INTEGER NOT NULL DEFAULT 6,
      includes_en TEXT[] NOT NULL DEFAULT '{}',
      cover_blob_key TEXT,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS audit_log (
      id SERIAL PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id INTEGER,
      diff JSONB,
      at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS consumed_tokens (
      jti TEXT PRIMARY KEY,
      consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL
    )
  `)

  // Seed the two rooms and 8 beds
  await db.execute(sql`
    INSERT INTO rooms (code, gender, bed_count, price_thb) VALUES
      ('male-dorm', 'male', 4, 350),
      ('female-dorm', 'female', 4, 350)
    ON CONFLICT (code) DO NOTHING
  `)

  await db.execute(sql`
    INSERT INTO beds (room_id, label, status)
    SELECT r.id, b.label, 'active'
    FROM (VALUES
      ('male-dorm','A'), ('male-dorm','B'), ('male-dorm','C'), ('male-dorm','D'),
      ('female-dorm','A'), ('female-dorm','B'), ('female-dorm','C'), ('female-dorm','D')
    ) AS b(room_code, label)
    JOIN rooms r ON r.code = b.room_code
    ON CONFLICT (room_id, label) DO NOTHING
  `)

  // Seed a lockbox code for each bed (fixed code — tests don't need random values)
  await db.execute(sql`
    INSERT INTO lockbox_codes (bed_id, code)
    SELECT id, '0000' FROM beds
  `)

  return db
}

// ─── Factory helpers ──────────────────────────────────────────────────────────

export async function seedGuest(
  db: TestDb,
  overrides: Partial<typeof schema.guests.$inferInsert> = {},
) {
  const [guest] = await db
    .insert(schema.guests)
    .values({
      fullName: 'Test Guest',
      email: `test-${Date.now()}@example.com`,
      gender: 'male',
      ...overrides,
    })
    .returning()
  return guest!
}

export async function seedReservation(
  db: TestDb,
  guestId: number,
  bedIds: number[],
  overrides: Partial<typeof schema.reservations.$inferInsert> = {},
) {
  const checkIn = overrides.checkIn ?? '2026-06-01'
  const checkOut = overrides.checkOut ?? '2026-06-03'

  const [reservation] = await db
    .insert(schema.reservations)
    .values({
      code: `TEST-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      guestId,
      checkIn,
      checkOut,
      totalThb: 700,
      depositThb: 210,
      status: 'confirmed',
      ...overrides,
    })
    .returning()

  if (!reservation) throw new Error('Reservation seed failed')

  // Insert bed-night rows
  const nights = buildNightList(checkIn, checkOut)
  const rows = bedIds.flatMap((bedId) =>
    nights.map((night) => ({ reservationId: reservation.id, bedId, night })),
  )
  if (rows.length > 0) {
    await db.insert(schema.reservationBeds).values(rows)
  }

  return reservation
}

function buildNightList(checkIn: string, checkOut: string): string[] {
  const nights: string[] = []
  // Use UTC noon to match getNightsInRange in src/lib/availability.ts
  const cursor = new Date(`${checkIn}T12:00:00Z`)
  const end = new Date(`${checkOut}T12:00:00Z`)
  while (cursor < end) {
    nights.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return nights
}

export async function getBedIdByLabel(
  db: TestDb,
  roomCode: string,
  label: string,
): Promise<number> {
  const [row] = await db
    .select({ id: schema.beds.id })
    .from(schema.beds)
    .innerJoin(schema.rooms, sql`${schema.rooms.id} = ${schema.beds.roomId}`)
    .where(sql`${schema.rooms.code} = ${roomCode} AND ${schema.beds.label} = ${label}`)
    .limit(1)
  if (!row) throw new Error(`Bed ${roomCode}/${label} not found`)
  return row.id
}
