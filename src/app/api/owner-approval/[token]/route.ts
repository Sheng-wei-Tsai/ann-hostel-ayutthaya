// Review and approve / reject for the hostel owner — no admin login required.
// Token is an HMAC-signed JWT (48h TTL) embedded in the notification email.
//
// GET  /api/owner-approval/:token  — show decision form
// POST /api/owner-approval/:token  — apply signed decision

import messages from '../../../../../messages/en.json'
import { rejectPendingReservation } from '@/server/actions/rejectPendingReservation'
import { type NextRequest, NextResponse } from 'next/server'
import { peekApprovalToken, verifyApprovalToken } from '@/lib/owner-approval-token'
import { getDb } from '@/lib/db'
import { reservations, guests } from '@db/schema'
import { eq } from 'drizzle-orm'
import { confirmReservation } from '@/server/actions/confirmReservation'
import { sendConfirmationEmail } from '@/lib/email-tasks'
import { logger } from '@/lib/logger'
import { ownerApprovalLimiter } from '@/lib/ratelimit'

export const dynamic = 'force-dynamic'

// ─── Shared helpers ───────────────────────────────────────────────────────────

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function html(body: string, title = 'UNIT 2 — Booking', status = 200): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
    <style>
      body{font-family:Georgia,serif;background:#FAF4E7;color:#2B2420;margin:0;padding:40px 16px;min-height:100dvh}
      .card{max-width:480px;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #E8DCC4;padding:32px 28px;box-shadow:0 2px 12px rgba(0,0,0,.07)}
      h1{color:#6C5242;font-size:22px;font-weight:400;margin:0 0 16px}
      p{line-height:1.7;margin:0 0 16px}
      .code{font-family:monospace;font-size:20px;font-weight:700;letter-spacing:4px;background:#E8DCC4;border-radius:6px;padding:8px 14px;display:inline-block;margin-bottom:16px}
      textarea{width:100%;box-sizing:border-box;border:1px solid #E8DCC4;border-radius:8px;padding:10px;font-family:Georgia,serif;font-size:14px;background:#FAF4E7;resize:vertical;min-height:80px;margin:8px 0 16px}
      .btn{display:inline-block;padding:12px 28px;border-radius:8px;border:0;font-family:Georgia,serif;font-size:16px;cursor:pointer;text-decoration:none}
      .approve{background:#4A7C59;color:#fff}
      .reject{background:#C0392B;color:#fff}
      .muted{color:#8FA89B;font-size:13px}
    </style></head><body>${body}</body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8' } }
  )
}

async function loadReservation(code: string) {
  const db = getDb()
  const [row] = await db
    .select({ res: reservations, guest: guests })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .where(eq(reservations.code, code))
    .limit(1)
  return row ?? null
}

// ─── GET — show decision form ────────────────────────────────────────

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
): Promise<Response> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const { success } = await ownerApprovalLimiter.limit(`owner-approval:${ip}`)
  if (!success) {
    return html(`<div class="card"><h1>Too many requests</h1><p>Please try again later.</p></div>`, 'Too Many Requests')
  }

  const { token } = await params
  // Peek — verify signature/expiry without consuming the JTI.
  // The JTI is consumed only on the terminal action (POST only).
  const payload = await peekApprovalToken(token)

  if (!payload) {
    return html(
      `<div class="card"><h1>Link expired or invalid</h1>
      <p>This approval link has expired (48h limit) or is no longer valid.</p>
      <p>Log into the admin panel to manage this reservation manually.</p>
      <p class="muted">UNIT 2 Hostel · Ayutthaya</p></div>`
    )
  }

  const { code, decision } = payload
  const row = await loadReservation(code)

  if (!row) {
    return html(`<div class="card"><h1>Reservation not found</h1><p>Code: <span class="code">${escapeHtml(code)}</span></p></div>`)
  }

  const { res, guest } = row

  if (res.status !== 'pending_owner_approval') {
    return html(
      `<div class="card"><h1>Already handled</h1>
      <p>Reservation <span class="code">${escapeHtml(code)}</span> is already <strong>${escapeHtml(res.status)}</strong>.</p>
      <p class="muted">No action needed.</p></div>`
    )
  }

  if (decision === 'approve') {
    return html(`<div class="card"><h1>${escapeHtml(messages.ownerApprove)}</h1>
      <p class="code">${escapeHtml(code)}</p>
      <p>${escapeHtml(guest.fullName)} · ${escapeHtml(res.checkIn)} → ${escapeHtml(res.checkOut)}</p>
      <form method="POST"><button class="btn approve" type="submit">${escapeHtml(messages.ownerApprove)}</button></form></div>`)
  }

  // decision === 'reject' → show form
  const rejectActionUrl = `/api/owner-approval/${encodeURIComponent(token)}`
  return html(
    `<div class="card">
      <h1>Reject booking?</h1>
      <p>Code: <span class="code">${escapeHtml(code)}</span></p>
      <p><strong>${escapeHtml(guest.fullName)}</strong> · ${escapeHtml(res.checkIn)} → ${escapeHtml(res.checkOut)}</p>
      <form method="POST" action="${rejectActionUrl}">
        <label style="font-size:14px;color:#6C5242">Reason (optional — sent to guest):</label>
        <textarea name="reason" placeholder="e.g. Fully booked for those dates"></textarea>
        <button type="submit" class="btn reject">Confirm Rejection</button>
      </form>
      <p class="muted" style="margin-top:16px">UNIT 2 Hostel · Ayutthaya</p>
    </div>`
  )
}

// ─── POST — process decision ─────────────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
): Promise<Response> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const { success } = await ownerApprovalLimiter.limit(`owner-approval:${ip}`)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  const { token } = await params
  const payload = await verifyApprovalToken(token)

  if (!payload) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 400 })
  }

  const { code } = payload
  const row = await loadReservation(code)

  if (!row) {
    return html(`<div class="card"><h1>Reservation not found</h1><p>Code: ${escapeHtml(code)}</p></div>`)
  }

  if (row.res.status !== 'pending_owner_approval') {
    return html(
      `<div class="card"><h1>Already handled</h1>
      <p>Reservation <span class="code">${escapeHtml(code)}</span> is already <strong>${escapeHtml(row.res.status)}</strong>.</p></div>`
    )
  }

  if (payload.decision === 'approve') {
    const { res, guest } = row
    const result = await confirmReservation(code, 'owner-link')
    if (!result.ok) {
      logger.error('owner-approval.confirm_failed', { code, error: result.error })
      return html(`<div class="card"><h1>Something went wrong</h1><p>${escapeHtml(result.error ?? 'Unknown error')}</p></div>`)
    }

    await Promise.allSettled([
      sendConfirmationEmail(code),
      (async () => {
        const db = getDb()
        await db.update(reservations)
          .set({ ownerDecisionAt: new Date(), updatedAt: new Date() })
          .where(eq(reservations.code, code))
      })(),
    ])

    logger.info('owner-approval.approved', { code })

    return html(
      `<div class="card">
        <h1>✓ Booking Approved</h1>
        <p>Code: <span class="code">${escapeHtml(code)}</span></p>
        <p><strong>${escapeHtml(guest.fullName)}</strong><br>${escapeHtml(guest.email)}</p>
        <p>Check-in: ${escapeHtml(res.checkIn)}<br>Check-out: ${escapeHtml(res.checkOut)}</p>
        <p>A confirmation email has been sent to the guest.</p>
        <p class="muted">UNIT 2 Hostel · Ayutthaya</p>
      </div>`
    )
  }

  const formData = await req.formData()
  const reason = (formData.get('reason') as string | null)?.trim() || undefined

  const result = await rejectPendingReservation(code, 'owner-link', reason?.slice(0, 500))
  if (!result.ok) return NextResponse.json(result, { status: 409 })

  logger.info('owner-approval.rejected', { code, reason })

  return html(
    `<div class="card">
      <h1>Booking Rejected</h1>
      <p>Code: <span class="code">${code}</span></p>
      <p>The guest has been notified by email.</p>
      <p class="muted">UNIT 2 Hostel · Ayutthaya</p>
    </div>`
  )
}
