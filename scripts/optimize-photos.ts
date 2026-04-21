// Batch-converts JPEG/PNG source photos to optimised WebP in public/photos/.
// Run once after adding new photos: pnpm photos:optimize
// Source dirs: rooms/, outlook/  (repo root)
// Output dir:  public/photos/

import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

const ROOT = process.cwd()

const SOURCE_DIRS: Array<{ dir: string; outSubdir: string }> = [
  { dir: path.join(ROOT, 'rooms'),   outSubdir: 'rooms' },
  { dir: path.join(ROOT, 'outlook'), outSubdir: 'outlook' },
  { dir: path.join(ROOT, 'logo'),    outSubdir: 'brand' },
  { dir: path.join(ROOT, 'menu'),    outSubdir: 'menu' },
]

const OUTPUT_BASE = path.join(ROOT, 'public', 'photos')
const JPEG_QUALITY = 82
const WEBP_QUALITY = 82
const MAX_WIDTH = 1600

async function optimiseFile(src: string, dest: string) {
  fs.mkdirSync(path.dirname(dest), { recursive: true })

  await sharp(src)
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(dest)

  const srcSize = fs.statSync(src).size
  const outSize = fs.statSync(dest).size
  const saving = (((srcSize - outSize) / srcSize) * 100).toFixed(0)
  console.log(
    `  ${path.basename(src)} → ${path.basename(dest)} (${(outSize / 1024).toFixed(0)} KB, ${saving}% smaller)`
  )
}

async function run() {
  console.log('📸 Optimising photos...\n')
  let total = 0
  let errors = 0

  for (const { dir, outSubdir } of SOURCE_DIRS) {
    if (!fs.existsSync(dir)) {
      console.log(`  Skipping ${dir} (not found)`)
      continue
    }

    const outDir = path.join(OUTPUT_BASE, outSubdir)
    const files = fs
      .readdirSync(dir)
      .filter((f) => /\.(jpg|jpeg|png)$/i.test(f))

    if (files.length === 0) {
      console.log(`  No images in ${dir}`)
      continue
    }

    console.log(`${path.basename(dir)}/  →  public/photos/${outSubdir}/`)
    for (const file of files) {
      const src = path.join(dir, file)
      const outName = path.basename(file, path.extname(file)) + '.webp'
      const dest = path.join(outDir, outName)

      try {
        await optimiseFile(src, dest)
        total++
      } catch (err) {
        console.error(`  ❌ Failed: ${file} — ${String(err)}`)
        errors++
      }
    }
    console.log()
  }

  console.log(`\n✅ Done: ${total} files optimised${errors > 0 ? `, ${errors} errors` : ''}`)
}

run().catch((err) => {
  console.error('❌ Optimisation failed:', err)
  process.exit(1)
})
