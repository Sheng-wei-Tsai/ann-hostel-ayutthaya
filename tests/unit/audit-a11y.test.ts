import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const source = (path: string) => readFileSync(path, 'utf8')
it('hides menu ordinals from assistive technology and makes hidden booking controls inert', () => {
  expect(source('src/components/layout/NavMobile.tsx').match(/<span[^>]*aria-hidden="true"[^>]*>\s*\{num\}/g)).toHaveLength(2)
  for (const path of ['marketing/HeroBookCta', 'booking/StickyBookBar']) {
    expect(source('src/components/' + path + '.tsx')).toContain('inert={!visible}')
  }
})
it('provides a single localized image name for the star rating', () => {
  const stars = source('src/components/marketing/ReviewsStrip.tsx')
  expect(stars).toContain('role="img"')
  expect(stars).toContain("t('rating', { rating: review.rating })")
  expect(stars).toContain('aria-hidden="true"')
})
it('builds and serves the production app for browser tests', () => {
  const ci = source('.github/workflows/verify.yml')
  expect(ci).toMatch(/pnpm build[\s\S]*pnpm test:e2e/)
  expect(ci).toContain('RESEND_FROM:')
  expect(source('playwright.config.ts')).not.toContain('pnpm dev')
})

it('uses opaque light labels on dark textured headers where axe cannot infer contrast', () => {
  for (const slug of ['faq', 'about', 'contact', 'events', 'location', 'coworking', 'self-checkin']) {
    const page = source(`src/app/[locale]/${slug}/page.tsx`)
    expect.soft(page.match(/eyebrow text-[\w/]+/)?.[0], slug).toBe('eyebrow text-cream')
  }
  expect(source('src/app/[locale]/self-checkin/page.tsx')).toContain('eyebrow text-cream">{t(\'stepLabel\'')
})
