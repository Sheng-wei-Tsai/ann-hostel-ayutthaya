// SSE broadcaster — live bed availability stream.
// Listens on Postgres 'availability' channel via pg_notify.
// Sends initial availability_reset on connect; re-sends on invalidate notify.
// Fluid Compute Node.js runtime required (long-lived connection, not Edge).

import { calculateNights } from '@/lib/pricing'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'
import { getDb } from '@/lib/db'
import { beds, reservationBeds, reservations, blackouts, rooms } from '@db/schema'
import { and, gte, lt, inArray, eq } from 'drizzle-orm'
import { buildAvailabilityGrid } from '@/lib/availability'
import type { BedInfo, OccupiedNight, BlackoutPeriod } from '@/lib/availability'

export const dynamic = 'force-dynamic'
// Node.js runtime for long-lived pg LISTEN connection
export const runtime = 'nodejs'
// Vercel Pro: allow SSE connections up to 5 minutes before Fluid Compute recycles
export const maxDuration = 300

// Per-IP connection count — module-level map, per Fluid Compute instance (NOT a
// global limiter). Decrements only on abort cleanup, so timed-out/frozen
// instances can leak counts upward. Keep the cap generous: the homepage alone
// opens 2 streams (AvailabilitySection + NavAvailabilityDot), and many users
// share one egress IP behind mobile/corporate NAT. This guards against runaway
// abuse only — not a precise quota.
const ipConnectionCount = new Map<string, number>()
const MAX_CONNECTIONS_PER_IP = 20
const MAX_UNIQUE_IPS = 500
const HEARTBEAT_MS = 25_000

function getClientIp(request: Request): string {
  // x-vercel-forwarded-for is set by Vercel infrastructure and is not spoofable
  return (
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown'
  )
}

async function fetchAvailabilitySnapshot(
  from: string,
  to: string
): Promise<ReturnType<typeof buildAvailabilityGrid>> {
  const db = getDb()

  const [bedRows, occupiedRows, blackoutRows, roomRows] = await Promise.all([
    db.select({ id: beds.id, roomId: beds.roomId, label: beds.label, status: beds.status }).from(beds),
    db
      .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
      .from(reservationBeds)
      .innerJoin(reservations, eq(reservationBeds.reservationId, reservations.id))
      .where(
        and(
          gte(reservationBeds.night, from),
          lt(reservationBeds.night, to),
          inArray(reservations.status, ['pending', 'pending_owner_approval', 'confirmed', 'checkedin'])
        )
      ),
    db
      .select({ bedId: blackouts.bedId, startsOn: blackouts.startsOn, endsOn: blackouts.endsOn })
      .from(blackouts)
      .where(and(lt(blackouts.startsOn, to), gte(blackouts.endsOn, from))),
    db.select({ id: rooms.id, gender: rooms.gender }).from(rooms),
  ])

  const roomGenderMap = new Map(roomRows.map((r) => [r.id, r.gender]))
  const bedInfos: BedInfo[] = bedRows.map((b) => ({
    id: b.id,
    roomId: b.roomId,
    label: b.label,
    gender: roomGenderMap.get(b.roomId) ?? 'male',
    status: b.status,
  }))

  return buildAvailabilityGrid(
    bedInfos,
    occupiedRows as OccupiedNight[],
    blackoutRows as BlackoutPeriod[],
    from,
    to
  )
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export async function GET(request: Request) {
  const url = new URL(request.url)
  const from = url.searchParams.get('from') ?? ''
  const to = url.searchParams.get('to') ?? ''
  const hasRange = DATE_RE.test(from) && DATE_RE.test(to) && from < to

  if ((from || to) && (!hasRange || !(calculateNights(from, to) <= 366))) {
    return new Response('Invalid range', { status: 400 })
  }

  const ip = getClientIp(request)
  const current = ipConnectionCount.get(ip) ?? 0

  if (current >= MAX_CONNECTIONS_PER_IP) {
    logger.warn('sse.rate_limited', { ip, connections: current })
    return new Response('Too Many Connections', { status: 429 })
  }

  if (current === 0 && ipConnectionCount.size >= MAX_UNIQUE_IPS) {
    // Evict the entry with the lowest count to stay under the cap
    const oldest = [...ipConnectionCount.entries()].sort((a, b) => a[1] - b[1])[0]
    if (oldest) ipConnectionCount.delete(oldest[0])
  }

  ipConnectionCount.set(ip, current + 1)
  logger.info('sse.connected', { ip, connections: current + 1, from, to })

  // Neon serverless driver opened in WebSocket mode for LISTEN/NOTIFY support.
  // We need a raw pg client — neon() is HTTP-only. Use pg directly.
  // For LISTEN we import 'pg' (bundled in Node.js Fluid Compute runtime).
  const { Client } = await import('pg')
  // LISTEN/NOTIFY needs a direct (unpooled) connection — Neon's pooled endpoint
  // (PgBouncer txn mode) silently drops session-level LISTEN. Strip `-pooler`.
  const directUrl = env.DATABASE_URL.replace('-pooler.', '.')
  const pgClient = new Client({ connectionString: directUrl })

  let heartbeatTimer: ReturnType<typeof setInterval> | undefined
  let closed = false

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()

      function send(data: string) {
        if (closed) return
        try {
          controller.enqueue(enc.encode(`data: ${data}\n\n`))
        } catch {
          // controller may be closed; swallow
        }
      }

      function sendHeartbeat() {
        if (closed) return
        try {
          controller.enqueue(enc.encode(`: heartbeat\n\n`))
        } catch {
          // swallow
        }
      }

      async function sendSnapshot() {
        if (!hasRange) return
        try {
          const grid = await fetchAvailabilitySnapshot(from, to)
          const beds: Array<{ bedId: number; date: string; status: string }> = []
          for (const [bedId, nights] of Object.entries(grid)) {
            for (const [date, status] of Object.entries(nights)) {
              beds.push({ bedId: Number(bedId), date, status })
            }
          }
          send(JSON.stringify({ type: 'availability_reset', beds, ts: Date.now() }))
        } catch (err) {
          logger.error('sse.snapshot_failed', { ip, error: String(err) })
          // Tell the client — without this frame the UI spinner waits forever
          // for a snapshot that will never arrive.
          send(JSON.stringify({ type: 'snapshot_error', ts: Date.now() }))
        }
      }

      // Initial snapshot + connected ping FIRST — independent of LISTEN so the
      // client always receives data and stops its spinner, even when live
      // updates are unavailable (e.g. pooled DB endpoint rejecting LISTEN).
      await sendSnapshot()
      send(JSON.stringify({ type: 'connected', ts: Date.now() }))
      heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_MS)
      // Graceful shutdown when client disconnects
      request.signal.addEventListener('abort', cleanup, { once: true })

      // Live updates via LISTEN/NOTIFY. Non-fatal: on failure the client keeps
      // the snapshot and heartbeats — it just won't get live pushes.
      try {
        await pgClient.connect()
        await pgClient.query('LISTEN availability')
        logger.info('sse.listening', { ip })

        pgClient.on('notification', (msg) => {
          logger.debug('sse.notify', { channel: msg.channel, payload: msg.payload })
          // Re-query and push fresh snapshot to this client
          sendSnapshot().catch((err) => logger.error('sse.notify_snapshot_failed', { ip, error: String(err) }))
        })

        pgClient.on('error', (err) => {
          // Snapshot already delivered — don't tear down the stream.
          logger.error('sse.pg_error', { ip, error: String(err) })
        })
      } catch (err) {
        logger.warn('sse.listen_unavailable', { ip, error: String(err) })
      }

      function cleanup() {
        if (closed) return
        closed = true
        clearInterval(heartbeatTimer)
        pgClient.end().catch(() => {})
        const count = (ipConnectionCount.get(ip) ?? 1) - 1
        if (count <= 0) {
          ipConnectionCount.delete(ip)
        } else {
          ipConnectionCount.set(ip, count)
        }
        logger.info('sse.disconnected', { ip, remaining: ipConnectionCount.get(ip) ?? 0 })
        try {
          controller.close()
        } catch {
          // already closed
        }
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      // Disable Nginx/proxy buffering so events flush immediately
      'X-Accel-Buffering': 'no',
    },
  })
}
