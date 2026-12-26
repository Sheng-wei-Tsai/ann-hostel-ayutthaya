import { z, type ZodTypeAny } from 'zod'

/**
 * An array whose length is checked before its elements are.
 * `z.array(item).max(n)` still validates every element of an oversized array and
 * keeps an issue for each bad one (GHSA-mrhx-c7xc-m3w5, only fixed in zod 4).
 * Use this for arrays that arrive in a request body.
 */
export function boundedArray<T extends ZodTypeAny>(item: T, { min = 0, max }: { min?: number; max: number }) {
  return z.array(z.unknown()).min(min).max(max).pipe(z.array(item))
}
