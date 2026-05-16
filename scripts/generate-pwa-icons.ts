// Generates PWA icon set from the brand logo.
// Source: public/brand/logo-transparent.webp (500×500, transparent bg)
// Output: public/icons/*.png
// Run once: pnpm icons:generate

import sharp from 'sharp'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.resolve(__dirname, '../public/brand/logo-transparent.webp')
const OUT = path.resolve(__dirname, '../public/icons')

// Brand cream background — avoids black on iOS transparent
const BG = { r: 253, g: 248, b: 239, alpha: 1 } as const

async function main() {
  fs.mkdirSync(OUT, { recursive: true })

  // Standard sizes
  const sizes: Array<[number, string]> = [
    [16,  'icon-16x16'],
    [32,  'icon-32x32'],
    [180, 'apple-touch-icon'],
    [192, 'icon-192x192'],
    [512, 'icon-512x512'],
  ]

  for (const [size, name] of sizes) {
    await sharp(SRC)
      .flatten({ background: BG })
      .resize(size, size)
      .png()
      .toFile(path.join(OUT, `${name}.png`))
    console.log(`✓ ${name}.png (${size}×${size})`)
  }

  // Maskable: logo at 80% scale with cream padding (Android adaptive icon safe zone)
  const LOGO_SIZE = Math.round(512 * 0.8)
  const PADDING = Math.round(512 * 0.1)
  await sharp(SRC)
    .flatten({ background: BG })
    .resize(LOGO_SIZE, LOGO_SIZE)
    .extend({ top: PADDING, bottom: PADDING, left: PADDING, right: PADDING, background: BG })
    .png()
    .toFile(path.join(OUT, 'icon-512x512-maskable.png'))
  console.log(`✓ icon-512x512-maskable.png (512×512, maskable)`)

  console.log(`\nAll icons written to ${OUT}`)
}

main().catch((err) => { console.error(err); process.exit(1) })
