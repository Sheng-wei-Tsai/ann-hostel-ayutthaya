// SSE broadcaster — live bed availability stream.
// Listens on Postgres 'availability' channel via pg_notify.
// Fluid Compute Node.js runtime required (long-lived connection, not Edge).
// AGENT.md §Availability Broadcaster

import { neon } from '@neondatabase/serverless'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'
// Node.js runtime for long-lived pg LISTEN connection
export const runtime = 'nodejs'

// Per-IP connection count — module-level map reused across Fluid Compute requests
const ipConnectionCount = new Map<string, number>()
const MAX_CONNECTIONS_PER_IP = 3
const HEARTBEAT_MS = 25_000

function getClientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown'
  )
}

export async function GET(request: Request) {
  const ip = getClientIp(request)
  const current = ipConnectionCount.get(ip) ?? 0

  if (current >= MAX_CONNECTIONS_PER_IP) {
    logger.warn('sse.rate_limited', { ip, connections: current })
    return new Response('Too Many Connections', { status: 429 })
  }

  ipConnectionCount.set(ip, current + 1)
  logger.info('sse.connected', { ip, connections: current + 1 })

  // Neon serverless driver opened in WebSocket mode for LISTEN/NOTIFY support.
  // We need a raw pg client — neon() is HTTP-only. Use pg directly.
  // For LISTEN we import 'pg' (bundled in Node.js Fluid Compute runtime).
  const { Client } = await import('pg')
  const pgClient = new Client({ connectionString: process.env.DATABASE_URL })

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

      try {
        await pgClient.connect()
        await pgClient.query('LISTEN availability')
        logger.info('sse.listening', { ip })

        pgClient.on('notification', (msg) => {
          logger.debug('sse.notify', { channel: msg.channel, payload: msg.payload })
          send(msg.payload ?? '{}')
        })

        pgClient.on('error', (err) => {
          logger.error('sse.pg_error', { ip, error: String(err) })
          cleanup()
        })

        // Initial snapshot event so client can reconcile immediately on connect
        send(JSON.stringify({ type: 'connected', ts: Date.now() }))

        heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_MS)

        // Graceful shutdown when client disconnects
        request.signal.addEventListener('abort', cleanup, { once: true })
      } catch (err) {
        logger.error('sse.connect_failed', { ip, error: String(err) })
        cleanup()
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
