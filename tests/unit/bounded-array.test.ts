import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { boundedArray } from '@/lib/bounded-array'

const ids = boundedArray(z.number().int().positive(), { min: 1, max: 4 })

describe('boundedArray', () => {
  // zod 3 checks every element of an array that is already too long and keeps one
  // issue per bad element (GHSA-mrhx-c7xc-m3w5), so a 1 MB body costs far more.
  it('rejects an oversized array without validating its elements', () => {
    const result = ids.safeParse(Array(100_000).fill('x'))
    expect(result.success).toBe(false)
    expect(result.error!.issues).toHaveLength(1)
    expect(result.error!.issues[0]!.code).toBe('too_big')
  })

  it('still validates length and elements of a normal array', () => {
    expect(ids.safeParse([1, 2]).data).toEqual([1, 2])
    expect(ids.safeParse([]).success).toBe(false)
    expect(ids.safeParse([1, -2]).success).toBe(false)
    expect(ids.safeParse('no').success).toBe(false)
  })
})
