// Integration test: the admin calendar must load the month it displays, so an
// empty cell always means the bed is free.

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import * as schema from '@db/schema'
import { createTestDb, getBedIdByLabel, seedGuest, seedReservation, type TestDb } from '../fixtures/db'

let db: TestDb
vi.mock('@/lib/db', () => ({ getDb: () => db }))
vi.mock('@/server/actions/createBlackout', () => ({ createBlackout: vi.fn() }))

const { default: AdminCalendarPage } = await import('@/app/admin/(protected)/calendar/page')

const render = async (month?: string) =>
  renderToStaticMarkup(await AdminCalendarPage({ searchParams: Promise.resolve({ month }) }))
const count = (html: string, title: string) => html.split(`title="${title}"`).length - 1

beforeEach(async () => { db = await createTestDb() })

describe('admin calendar', () => {
  it('shows bookings and blackouts for a month far from today', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest = await seedGuest(db)
    await seedReservation(db, guest.id, [bedId], { checkIn: '2031-05-10', checkOut: '2031-05-13' })
    await db.insert(schema.blackouts).values({ bedId, startsOn: '2031-05-20', endsOn: '2031-05-21' })

    const html = await render('2031-05')

    expect(html).toContain('May 2031')
    expect(count(html, 'confirmed')).toBe(3)
    expect(count(html, 'Blackout')).toBe(2)
  })

  it('includes a stay that started in the previous month', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest = await seedGuest(db)
    await seedReservation(db, guest.id, [bedId], { checkIn: '2031-04-29', checkOut: '2031-05-03' })
    expect(count(await render('2031-05'), 'confirmed')).toBe(2)
  })

  it('shows beds held for owner approval as taken', async () => {
    const bedId = await getBedIdByLabel(db, 'female-dorm', 'B')
    const guest = await seedGuest(db, { gender: 'female' })
    await seedReservation(db, guest.id, [bedId], {
      checkIn: '2031-05-10', checkOut: '2031-05-12', status: 'pending_owner_approval',
    })
    const html = await render('2031-05')
    expect(html.match(/<td[^>]*title="pending_owner_approval"[^>]*><span class="[^"]*bg-gold\/60/g)).toHaveLength(2)
  })

  it('pages by loading the next month from the server, across year ends', async () => {
    const html = await render('2031-12')
    expect(html).toMatch(/aria-label="Previous month"[^>]*href="\/admin\/calendar\?month=2031-11"/)
    expect(html).toMatch(/aria-label="Next month"[^>]*href="\/admin\/calendar\?month=2032-01"/)
  })

  it.each([undefined, '2031-13', 'nonsense'])('falls back to the current Bangkok month for %s', async (month) => {
    const label = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' })
    expect(await render(month)).toContain(label.format(new Date()))
  })
})
