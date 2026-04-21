// Housekeeping cron — runs every 5 minutes (vercel.ts).
// Releases pending reservation holds older than 10 minutes.
// These are abandoned bookings where the guest started but never paid.

import { NextRequest, NextResponse } from 'next/server'
import { and, eq, lte } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, auditLog } from '@db/schema'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  // Verify Vercel cron secret
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const now = new Date()

  // Find all pending reservations whose hold window has expired
  const expired = await db
    .select({ id: reservations.id, code: reservations.code })
    .from(reservations)
    .where(
      and(
        eq(reservations.status, 'pending'),
        lte(reservations.pendingExpiresAt, now)
      )
    )

  if (expired.length === 0) {
    return NextResponse.json({ ok: true, released: 0 })
  }

  let released = 0
  for (const reservation of expired) {
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(reservations)
          .set({ status: 'cancelled', cancelledAt: now, updatedAt: now })
          .where(eq(reservations.id, reservation.id))

        await tx.insert(auditLog).values({
          actor: 'system',
          action: 'reservation.expired',
          entity: 'reservations',
          entityId: reservation.id,
          diff: { from: 'pending', to: 'cancelled', reason: 'pending_hold_expired' },
        })
      })
      released++
      logger.info('housekeeping.reservation_expired', { code: reservation.code })
    } catch (err) {
      logger.error('housekeeping.expire_failed', { code: reservation.code, error: String(err) })
    }
  }

  logger.info('housekeeping.complete', { released, checked: expired.length })
  return NextResponse.json({ ok: true, released })
}
