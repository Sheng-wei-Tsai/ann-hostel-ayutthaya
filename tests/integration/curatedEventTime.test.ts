import { afterEach, expect, it, vi } from 'vitest'
import { createCuratedEvent } from '@/server/actions/createCuratedEvent'
import { updateCuratedEvent } from '@/server/actions/updateCuratedEvent'

const { values, set, getDb } = vi.hoisted(() => {
  const returning = async () => [{ id: 1 }]
  const values = vi.fn(() => ({ returning }))
  const set = vi.fn(() => ({ where: () => ({ returning }) }))
  return { values, set, getDb: vi.fn(() => ({ insert: () => ({ values }), update: () => ({ set }) })) }
})

vi.mock('@/lib/db', () => ({ getDb }))
vi.mock('@/server/auth', () => ({ requireAdminSession: vi.fn() }))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn() } }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

afterEach(() => vi.clearAllMocks())

function form(start: string, end: string) {
  const data = new FormData()
  data.set('id', '1')
  data.set('titleEn', 'Local market')
  data.set('eventDate', start)
  data.set('endDate', end)
  return data
}

it.each([
  ['2030-01-15T18:30+0700', '2030-01-15T13:00Z'],
  ['2030-01-15T18:30:00+07:00', '2030-01-15T08:00:00-0500'],
  ['2030-01-15T11:30:00.000Z', '2030-01-15T20:00+07:00'],
])('keeps the same instants when creating and editing %s', async (start, end) => {
  const expected = expect.objectContaining({
    eventDate: new Date('2030-01-15T11:30:00Z'),
    endDate: new Date('2030-01-15T13:00:00Z'),
  })
  expect(await createCuratedEvent(null, form(start, end))).toMatchObject({ ok: true })
  expect(values).toHaveBeenCalledWith(expected)
  expect(await updateCuratedEvent(null, form(start, end))).toMatchObject({ ok: true })
  expect(set).toHaveBeenCalledWith(expected)
})

it('rejects impossible dates and missing offsets before writing', async () => {
  for (const invalid of ['2030-02-30T12:00Z', '2030-01-15T11:30', '2030-01-15T12:00+07']) {
    const input = form(invalid, '2030-01-15T13:00Z')
    expect(await createCuratedEvent(null, input)).toMatchObject({ ok: false })
    expect(await updateCuratedEvent(null, input)).toMatchObject({ ok: false })
  }
  expect(getDb).not.toHaveBeenCalled()
})
