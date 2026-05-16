// Downloads Google Places photos for all cached attractions and saves to public/photos/places/.
// Run once (or after cron refreshes photos): pnpm photos:places
// Requires GOOGLE_PLACES_API_KEY and DATABASE_URL in .env.local

import fs from 'fs'
import path from 'path'
import { Client } from 'pg'
import sharp from 'sharp'

const OUT_DIR = path.join(process.cwd(), 'public', 'photos', 'places')

async function main() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) throw new Error('GOOGLE_PLACES_API_KEY not set')

  const dbUrl = process.env.DATABASE_URL
  if (!dbUrl) throw new Error('DATABASE_URL not set')

  fs.mkdirSync(OUT_DIR, { recursive: true })

  const client = new Client(dbUrl)
  await client.connect()

  const { rows } = await client.query<{ local_id: string; photo_name: string }>(`
    SELECT d.local_id, p.photo_name
    FROM cached_place_details d
    JOIN cached_place_photos p ON p.place_id = d.place_id
    WHERE d.local_id IS NOT NULL AND d.local_id != 'hostel'
    ORDER BY d.local_id
  `)
  await client.end()

  console.log(`Downloading ${rows.length} photos...`)

  for (const row of rows) {
    const outPath = path.join(OUT_DIR, `${row.local_id}.webp`)
    if (fs.existsSync(outPath)) {
      console.log(`  skip  ${row.local_id} (already exists)`)
      continue
    }

    try {
      // Step 1: get photoUri from Google (skipHttpRedirect=true avoids redirect)
      const metaRes = await fetch(
        `https://places.googleapis.com/v1/${row.photo_name}/media?maxWidthPx=1200&key=${apiKey}&skipHttpRedirect=true`,
      )
      if (!metaRes.ok) throw new Error(`meta ${metaRes.status}`)
      const meta = await metaRes.json() as { photoUri?: string }
      if (!meta.photoUri) throw new Error('no photoUri in response')

      // Step 2: fetch actual image bytes
      const imgRes = await fetch(meta.photoUri)
      if (!imgRes.ok) throw new Error(`img ${imgRes.status}`)
      const buf = Buffer.from(await imgRes.arrayBuffer())

      // Step 3: convert to WebP at 82q, max 1200px wide
      await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toFile(outPath)
      console.log(`  saved ${row.local_id}.webp`)
    } catch (err) {
      console.error(`  ERROR ${row.local_id}: ${err}`)
    }
  }

  console.log('Done.')
}

main().catch((err) => { console.error(err); process.exit(1) })
