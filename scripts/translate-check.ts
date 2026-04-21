// Translation key checker — AGENT.md §Content / Translation Agent (check mode).
// Diffs EN keys against TH and ZH, prints missing keys, exits non-zero if any found.
// Run: pnpm translate:check

import fs from 'fs'
import path from 'path'

const MESSAGES_DIR = path.join(process.cwd(), 'messages')

function readJson(locale: string): Record<string, unknown> {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`)
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>
}

/** Flatten nested keys to dot-notation: { a: { b: 'x' } } → ['a.b'] */
function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = []
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, full))
    } else {
      keys.push(full)
    }
  }
  return keys
}

const en = readJson('en')
const th = readJson('th')
const zh = readJson('zh')

const enKeys = new Set(flattenKeys(en))
const thKeys = new Set(flattenKeys(th))
const zhKeys = new Set(flattenKeys(zh))

const missingTh = [...enKeys].filter((k) => !thKeys.has(k))
const missingZh = [...enKeys].filter((k) => !zhKeys.has(k))

// Keys in TH/ZH not in EN (orphaned)
const orphanTh = [...thKeys].filter((k) => !enKeys.has(k))
const orphanZh = [...zhKeys].filter((k) => !enKeys.has(k))

let exitCode = 0

if (missingTh.length > 0) {
  console.error(`\n❌ Missing in th.json (${missingTh.length}):`)
  missingTh.forEach((k) => console.error(`   ${k}`))
  exitCode = 1
}

if (missingZh.length > 0) {
  console.error(`\n❌ Missing in zh.json (${missingZh.length}):`)
  missingZh.forEach((k) => console.error(`   ${k}`))
  exitCode = 1
}

if (orphanTh.length > 0) {
  console.warn(`\n⚠️  Orphaned in th.json (not in en.json — ${orphanTh.length}):`)
  orphanTh.forEach((k) => console.warn(`   ${k}`))
}

if (orphanZh.length > 0) {
  console.warn(`\n⚠️  Orphaned in zh.json (not in en.json — ${orphanZh.length}):`)
  orphanZh.forEach((k) => console.warn(`   ${k}`))
}

if (exitCode === 0) {
  console.log(`✅ All ${enKeys.size} EN keys are present in TH and ZH`)
}

process.exit(exitCode)
