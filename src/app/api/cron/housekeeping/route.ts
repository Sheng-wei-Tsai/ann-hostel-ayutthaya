// Housekeeping cron — runs daily at 03:00 UTC (vercel.ts).
// Expires pending / pending_owner_approval reservations past their TTL.
// 48h owner-approval window — auto-cancels if no decision is made.

import { NextRequest, NextResponse } from 'next/server'
import { and, inArray, lte, lt } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, reservationBeds, auditLog, consumedTokens } from '@db/schema'
import { eq } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { retryFailedEmails, sendBookingExpired } from '@/lib/email-tasks'
import { verifyCronSecret } from '@/lib/cron-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!verifyCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const now = new Date()

  const expired = await db
    .select({ id: reservations.id, code: reservations.code, status: reservations.status, locale: reservations.locale })
    .from(reservations)
    .where(
      and(
        inArray(reservations.status, ['pending', 'pending_owner_approval']),
        lte(reservations.pendingExpiresAt, now)
      )
    )

  let released = 0
  for (const reservation of expired) {
    try {
      let didCancel = false
      await db.transaction(async (tx) => {
        // Re-check status inside tx — owner may have confirmed between our SELECT and this UPDATE
        const updated = await tx
          .update(reservations)
          .set({ status: 'cancelled', cancelledAt: now, updatedAt: now })
          .where(
            and(
              eq(reservations.id, reservation.id),
              inArray(reservations.status, ['pending', 'pending_owner_approval'])
            )
          )
          .returning({ id: reservations.id })

        if (!updated[0]) return // already confirmed/cancelled — skip

        // Snapshot then free bed×night slots so UNIQUE doesn't permanently lock them.
        const freedBeds = await tx
          .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
          .from(reservationBeds)
          .where(eq(reservationBeds.reservationId, reservation.id))

        await tx
          .delete(reservationBeds)
          .where(eq(reservationBeds.reservationId, reservation.id))

        await tx.insert(auditLog).values({
          actor: 'system',
          action: 'reservation.expired',
          entity: 'reservations',
          entityId: reservation.id,
          diff: { from: reservation.status, to: 'cancelled', reason: 'pending_hold_expired', freedBeds },
        })
        didCancel = true
      })

      if (didCancel) {
        released++
        logger.info('housekeeping.reservation_expired', { code: reservation.code, status: reservation.status })
        if (reservation.status === 'pending_owner_approval') {
          await sendBookingExpired(reservation.code)
        }
      } else {
        logger.info('housekeeping.reservation_skipped', { code: reservation.code, reason: 'already_processed' })
      }
    } catch (err) {
      logger.error('housekeeping.expire_failed', { code: reservation.code, error: String(err) })
    }
  }

  logger.info('housekeeping.complete', { released, checked: expired.length })

  // Purge expired consumed tokens (replay-protection table stays small)
  const { rowCount: purgedTokens } = await db
    .delete(consumedTokens)
    .where(lt(consumedTokens.expiresAt, now))
  if ((purgedTokens ?? 0) > 0) {
    logger.info('housekeeping.tokens_purged', { count: purgedTokens })
  }

  const emailStats = await retryFailedEmails()
  if (emailStats.retried > 0) {
    logger.info('housekeeping.email_retry', emailStats)
  }

  return NextResponse.json({ ok: true, released, emailRetried: emailStats.retried, emailSucceeded: emailStats.succeeded })
}
