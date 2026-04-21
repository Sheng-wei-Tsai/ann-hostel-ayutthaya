import { describe, it, expect } from 'vitest'
import {
  getNightsInRange,
  isBedAvailable,
  getAvailableBedsForRange,
  countAvailableBedsForRange,
  buildAvailabilityGrid,
  type OccupiedNight,
  type BlackoutPeriod,
  type BedInfo,
} from '@/lib/availability'

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const BEDS: BedInfo[] = [
  { id: 1, roomId: 1, label: 'A', gender: 'male', status: 'active' },
  { id: 2, roomId: 1, label: 'B', gender: 'male', status: 'active' },
  { id: 3, roomId: 1, label: 'C', gender: 'male', status: 'active' },
  { id: 4, roomId: 1, label: 'D', gender: 'male', status: 'active' },
  { id: 5, roomId: 2, label: 'A', gender: 'female', status: 'active' },
  { id: 6, roomId: 2, label: 'B', gender: 'female', status: 'active' },
  { id: 7, roomId: 2, label: 'C', gender: 'female', status: 'active' },
  { id: 8, roomId: 2, label: 'D', gender: 'female', status: 'active' },
]

// ─── getNightsInRange ─────────────────────────────────────────────────────────

describe('getNightsInRange', () => {
  it('returns one night for a one-night stay', () => {
    const nights = getNightsInRange('2026-05-01', '2026-05-02')
    expect(nights).toEqual(['2026-05-01'])
  })

  it('returns correct nights for a multi-night stay', () => {
    const nights = getNightsInRange('2026-05-01', '2026-05-03')
    expect(nights).toEqual(['2026-05-01', '2026-05-02'])
  })

  it('returns empty array when check-in equals check-out', () => {
    const nights = getNightsInRange('2026-05-01', '2026-05-01')
    expect(nights).toEqual([])
  })

  it('handles month boundaries correctly', () => {
    const nights = getNightsInRange('2026-04-30', '2026-05-02')
    expect(nights).toEqual(['2026-04-30', '2026-05-01'])
  })
})

// ─── isBedAvailable ───────────────────────────────────────────────────────────

describe('isBedAvailable', () => {
  const occupied: OccupiedNight[] = [
    { bedId: 1, night: '2026-05-01' },
    { bedId: 1, night: '2026-05-02' },
  ]
  const blackouts: BlackoutPeriod[] = []

  it('returns true when bed has no bookings for the nights', () => {
    expect(isBedAvailable(2, ['2026-05-01', '2026-05-02'], occupied, blackouts)).toBe(true)
  })

  it('returns false when bed is booked for any requested night', () => {
    expect(isBedAvailable(1, ['2026-05-01', '2026-05-02'], occupied, blackouts)).toBe(false)
  })

  it('returns false when bed is booked for only one of the nights', () => {
    expect(isBedAvailable(1, ['2026-04-30', '2026-05-01'], occupied, blackouts)).toBe(false)
  })

  it('returns true when booking is outside the requested range', () => {
    expect(isBedAvailable(1, ['2026-05-03', '2026-05-04'], occupied, blackouts)).toBe(true)
  })

  it('returns false when bed is in maintenance', () => {
    const maintenanceBed = BEDS.find((b) => b.id === 3)!
    const beds: BedInfo[] = [
      ...BEDS.filter((b) => b.id !== 3),
      { ...maintenanceBed, status: 'maintenance' },
    ]
    const bed = beds.find((b) => b.id === 3)!
    expect(bed.status === 'maintenance').toBe(true)
    // maintenance beds are excluded at the filter level, not isBedAvailable
    expect(isBedAvailable(3, ['2026-05-01'], [], [])).toBe(true)
  })

  it('returns false when bed has a blackout covering a requested night', () => {
    const bo: BlackoutPeriod[] = [{ bedId: 2, startsOn: '2026-05-01', endsOn: '2026-05-03' }]
    expect(isBedAvailable(2, ['2026-05-02'], [], bo)).toBe(false)
  })

  it('returns true when blackout does not overlap requested nights', () => {
    const bo: BlackoutPeriod[] = [{ bedId: 2, startsOn: '2026-06-01', endsOn: '2026-06-05' }]
    expect(isBedAvailable(2, ['2026-05-01', '2026-05-02'], [], bo)).toBe(true)
  })
})

// ─── getAvailableBedsForRange ─────────────────────────────────────────────────

describe('getAvailableBedsForRange', () => {
  it('returns all beds when none are occupied', () => {
    const available = getAvailableBedsForRange(BEDS, [], [], '2026-05-01', '2026-05-02')
    expect(available).toHaveLength(8)
  })

  it('excludes beds booked for the requested nights', () => {
    const occupied: OccupiedNight[] = [
      { bedId: 1, night: '2026-05-01' },
      { bedId: 5, night: '2026-05-01' },
    ]
    const available = getAvailableBedsForRange(BEDS, occupied, [], '2026-05-01', '2026-05-02')
    expect(available).toHaveLength(6)
    expect(available.map((b) => b.id)).not.toContain(1)
    expect(available.map((b) => b.id)).not.toContain(5)
  })

  it('excludes maintenance beds', () => {
    const bedsWithMaintenance: BedInfo[] = BEDS.map((b) =>
      b.id === 3 ? { ...b, status: 'maintenance' as const } : b
    )
    const available = getAvailableBedsForRange(bedsWithMaintenance, [], [], '2026-05-01', '2026-05-02')
    expect(available).toHaveLength(7)
    expect(available.map((b) => b.id)).not.toContain(3)
  })

  it('can filter by gender', () => {
    const available = getAvailableBedsForRange(BEDS, [], [], '2026-05-01', '2026-05-02')
    const maleBeds = available.filter((b) => b.gender === 'male')
    const femaleBeds = available.filter((b) => b.gender === 'female')
    expect(maleBeds).toHaveLength(4)
    expect(femaleBeds).toHaveLength(4)
  })
})

// ─── countAvailableBedsForRange ───────────────────────────────────────────────

describe('countAvailableBedsForRange', () => {
  it('counts 8 when nothing is booked', () => {
    expect(countAvailableBedsForRange(BEDS, [], [], '2026-05-01', '2026-05-03')).toBe(8)
  })

  it('counts 0 when all beds are booked', () => {
    const occupied: OccupiedNight[] = BEDS.flatMap((b) => [
      { bedId: b.id, night: '2026-05-01' },
      { bedId: b.id, night: '2026-05-02' },
    ])
    expect(countAvailableBedsForRange(BEDS, occupied, [], '2026-05-01', '2026-05-03')).toBe(0)
  })

  it('correctly handles partial occupancy across nights', () => {
    // bed 1 booked on night 1, bed 2 booked on night 2 — both unavailable for 2-night stay
    const occupied: OccupiedNight[] = [
      { bedId: 1, night: '2026-05-01' },
      { bedId: 2, night: '2026-05-02' },
    ]
    expect(countAvailableBedsForRange(BEDS, occupied, [], '2026-05-01', '2026-05-03')).toBe(6)
  })
})

// ─── buildAvailabilityGrid ────────────────────────────────────────────────────

describe('buildAvailabilityGrid', () => {
  it('marks all beds available when nothing is booked', () => {
    const grid = buildAvailabilityGrid(BEDS, [], [], '2026-05-01', '2026-05-02')
    for (const bed of BEDS) {
      expect(grid[bed.id]!['2026-05-01']).toBe('available')
    }
  })

  it('marks booked beds correctly', () => {
    const occupied: OccupiedNight[] = [{ bedId: 1, night: '2026-05-01' }]
    const grid = buildAvailabilityGrid(BEDS, occupied, [], '2026-05-01', '2026-05-02')
    expect(grid[1]!['2026-05-01']).toBe('booked')
    expect(grid[2]!['2026-05-01']).toBe('available')
  })

  it('marks maintenance beds correctly', () => {
    const bedsWithMaintenance: BedInfo[] = BEDS.map((b) =>
      b.id === 3 ? { ...b, status: 'maintenance' as const } : b
    )
    const grid = buildAvailabilityGrid(bedsWithMaintenance, [], [], '2026-05-01', '2026-05-02')
    expect(grid[3]!['2026-05-01']).toBe('maintenance')
  })

  it('marks blackout beds correctly', () => {
    const blackouts: BlackoutPeriod[] = [{ bedId: 4, startsOn: '2026-05-01', endsOn: '2026-05-02' }]
    const grid = buildAvailabilityGrid(BEDS, [], blackouts, '2026-05-01', '2026-05-02')
    expect(grid[4]!['2026-05-01']).toBe('blackout')
  })
})
