import { expect, it, vi } from 'vitest'
import { fetchGoogleEvents } from '@/lib/google-events'

it('leaves the event feed empty without provider credentials', async () => {
  vi.stubEnv('SERPAPI_KEY', '')
  try {
    expect(await fetchGoogleEvents()).toEqual([])
  } finally {
    vi.unstubAllEnvs()
  }
})

it('rejects synthetic, expired or past cached listings', async () => {
  const { isCurrentListing } = await import('@/lib/event-freshness')
  const now = new Date('2026-12-26T00:00:00Z')
  const future = new Date('2027-01-01T00:00:00Z')
  const record = { externalId: 'google-123', eventDate: future, expiresAt: future }
  expect(isCurrentListing(record, now)).toBe(true)
  expect(isCurrentListing({ ...record, eventDate: future.toISOString(), expiresAt: future.toISOString() }, now)).toBe(true)
  expect(isCurrentListing({ ...record, externalId: 'static-songkran' }, now)).toBe(false)
  expect(isCurrentListing({ ...record, eventDate: now }, now)).toBe(false)
  expect(isCurrentListing({ ...record, expiresAt: now }, now)).toBe(false)
})
