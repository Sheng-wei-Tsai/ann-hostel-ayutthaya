import { expect, it, vi } from 'vitest'
import { bookTour } from '@/server/actions/bookTour'
import { createPendingReservation } from '@/server/actions/createPendingReservation'
import { getDb } from '@/lib/db'

vi.mock('@/lib/db', () => ({ getDb: vi.fn() }))

it('returns the guest email error for invalid bookings without accessing the database', async () => {
  const guest = { fullName: 'Test Guest', email: 'invalid', gender: 'male' }
  const error = { ok: false, error: 'Invalid email' }
  expect(await bookTour({ guest, tourSlug: 'test', tourDate: '2032-01-01', partySize: 2 })).toEqual(error)
  expect(await createPendingReservation({
    guest, checkIn: '2032-01-01', checkOut: '2032-01-02', bedIds: [1], locale: 'en',
  })).toEqual(error)
  expect(getDb).not.toHaveBeenCalled()
})
