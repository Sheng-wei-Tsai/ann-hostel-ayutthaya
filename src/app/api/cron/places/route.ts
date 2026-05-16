// Places cron — runs daily at 05:00 UTC (vercel.ts).
// Refreshes hostel details/reviews/photos and attraction photos from Google Places API.
// Computes walking distances via Distance Matrix API.
// Falls back gracefully — errors in one section do not abort others.

import { NextRequest, NextResponse } from 'next/server'
import { refreshHostelPlace, refreshAttractionPlaces, refreshDistanceMatrix } from '@/server/actions/places-cache'
import { logger } from '@/lib/logger'
import { verifyCronSecret } from '@/lib/cron-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!verifyCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const results = {
    hostel: null as { ok: boolean; error?: string } | null,
    attractions: null as { ok: boolean; refreshed: number; errors: string[] } | null,
    distances: null as { ok: boolean; updated: number; error?: string } | null,
    errors: [] as string[],
  }

  try {
    results.hostel = await refreshHostelPlace()
    if (!results.hostel.ok) results.errors.push(`hostel: ${results.hostel.error}`)
    logger.info('cron.places.hostel_done', results.hostel)
  } catch (err) {
    const msg = `hostel: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.places.hostel_failed', { error: msg })
  }

  try {
    results.attractions = await refreshAttractionPlaces()
    if (results.attractions.errors.length > 0) {
      results.errors.push(...results.attractions.errors.map((e) => `attraction: ${e}`))
    }
    logger.info('cron.places.attractions_done', results.attractions)
  } catch (err) {
    const msg = `attractions: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.places.attractions_failed', { error: msg })
  }

  try {
    results.distances = await refreshDistanceMatrix()
    if (!results.distances.ok) results.errors.push(`distances: ${results.distances.error}`)
    logger.info('cron.places.distances_done', results.distances)
  } catch (err) {
    const msg = `distances: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.places.distances_failed', { error: msg })
  }

  const status = results.errors.length === 0 ? 200 : 207
  return NextResponse.json({ ok: results.errors.length === 0, ...results }, { status })
}
