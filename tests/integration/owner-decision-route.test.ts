import { expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { eq } from 'drizzle-orm'
import { reservations, reservationBeds } from '@db/schema'
import { createTestDb, getBedIdByLabel, seedGuest, seedReservation, type TestDb } from '../fixtures/db'
import { signApprovalToken } from '@/lib/owner-approval-token'
import { GET, POST } from '@/app/api/owner-approval/[token]/route'

let db: TestDb
vi.mock('@/lib/db', () => ({ getDb: () => db }))
vi.mock('@/lib/email-tasks', () => ({
  sendBookingRejected: vi.fn().mockResolvedValue({ ok: true }),
  sendConfirmationEmail: vi.fn().mockResolvedValue({ ok: true }),
}))

it.each(['approve', 'reject'] as const)('requires a single explicit POST to %s a pending stay', async decision => {
  db = await createTestDb()
  const guest = await seedGuest(db, { gender: 'male' })
  const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
  const stay = await seedReservation(db, guest.id, [bedId], {
    checkIn: '2030-01-01', checkOut: '2030-01-03', status: 'pending_owner_approval', depositThb: 0,
  })
  const params = Promise.resolve({ token: await signApprovalToken(stay.code, decision) })
  const url = 'http://localhost/api/owner-approval/test'
  const read = async () => (await db.select().from(reservations).where(eq(reservations.id, stay.id)))[0]
  const post = () => POST(new NextRequest(url, { method: 'POST', body: new URLSearchParams() }), { params })

  expect(await (await GET(new NextRequest(url), { params })).text()).toContain('method="POST"')
  expect((await read())?.status).toBe('pending_owner_approval')
  expect((await post()).status).toBe(200)
  expect((await read())?.status).toBe(decision === 'approve' ? 'confirmed' : 'cancelled')
  const allocation = await db.select().from(reservationBeds).where(eq(reservationBeds.reservationId, stay.id))
  expect(allocation).toHaveLength(decision === 'approve' ? 2 : 0)
  expect((await post()).status).toBe(400)
})
