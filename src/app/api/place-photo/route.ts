// Proxies Google Places New API photo requests server-side.
// Keeps GOOGLE_PLACES_API_KEY off the client — browsers only see /api/place-photo?name=...
import { type NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get('name')
  const w = request.nextUrl.searchParams.get('w') ?? '800'

  if (!name) return new NextResponse(null, { status: 400 })

  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) return new NextResponse(null, { status: 503 })

  try {
    // skipHttpRedirect=true returns JSON { photoUri } instead of redirecting.
    // We fetch that URI server-side so the API key never reaches the browser.
    const metaUrl =
      `https://places.googleapis.com/v1/${name}/media` +
      `?maxWidthPx=${w}&key=${apiKey}&skipHttpRedirect=true`

    const metaRes = await fetch(metaUrl)
    if (!metaRes.ok) return new NextResponse(null, { status: metaRes.status === 404 ? 404 : 502 })

    const meta = await metaRes.json() as { photoUri?: string }
    if (!meta.photoUri) return new NextResponse(null, { status: 502 })

    const imgRes = await fetch(meta.photoUri)
    if (!imgRes.ok) return new NextResponse(null, { status: 502 })

    return new NextResponse(imgRes.body, {
      headers: {
        'Content-Type': imgRes.headers.get('Content-Type') ?? 'image/jpeg',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=3600',
      },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }
}
