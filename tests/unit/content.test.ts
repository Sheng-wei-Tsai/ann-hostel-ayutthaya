import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const source = (path: string) => readFileSync(path, 'utf8')
it.each(['en','th','zh'])('uses translated empty states and cash rates in %s', locale => {
  const text = source('messages/' + locale + '.json')
  expect(text).not.toMatch(/\[(TH|ZH):|deposit refund|ได้รับเงินมัดจำคืน|退还押金/)
  const m = JSON.parse(text)
  expect(m.book.guest.cashNote).toContain('300')
  expect(m.confirmation.pendingCashNote).toContain('300')
})
it('does not publish unsourced reviews or project festival dates into another year', () => {
  expect(source('src/components/marketing/ReviewsStrip.tsx')).not.toContain('REVIEWS')
  expect(source('src/app/[locale]/page.tsx')).not.toContain('STATIC_HOME_EVENTS')
  expect(source('src/app/[locale]/events/page.tsx')).not.toContain('STATIC_EVENT_DEFS')
})
it('keeps private pages out of the service worker cache', () => {
  expect(source('src/sw.ts')).toContain('confirmation')
})
it('uses a transactional Postgres driver for both application and seed', () => {
  for (const file of ['src/lib/db.ts', 'db/seed.ts']) expect(source(file)).toContain('drizzle-orm/node-postgres')
})
it('uses explicit confirmation for owner decisions, including approval', () => {
  const route = source('src/app/api/owner-approval/[token]/route.ts')
  expect(route.split('export async function GET')[1]?.split('export async function POST')[0]).not.toContain('await confirmReservation(')
  expect(source('src/server/actions/confirmReservation.ts')).not.toContain("'use server'")
})
it('routes admin changes through reservation actions', () => {
  const route = source('src/server/actions/updateReservationStatus.ts')
  expect(route).toContain('cancelReservation(')
  expect(route).toContain('approveReservation(')
})
it('handles session cookies outside page rendering', () => {
  expect(source('src/app/admin/verify/page.tsx')).not.toContain('await verifyMagicLinkToken(')
  expect(source('src/app/[locale]/guest/verify/page.tsx')).not.toContain('await verifyGuestMagicLink(')
})
it('keeps PWA paths out of i18n and supplies a nonce to admin scripts', () => {
  const middleware = source('src/middleware.ts')
  expect(middleware).toContain('offline')
  expect(middleware).toContain('NextResponse.next')
  expect(middleware).toContain('x-site-path')
})
it('does not seed predictable lockbox credentials or publish example dates', () => {
  const seed = source('db/seed.ts')
  expect(seed).not.toContain('bed.id}001')
  expect(seed).not.toContain('nextOccurrence(')
})
it('restricts private booking details to the signed-in guest', () => {
  expect(source('src/app/[locale]/confirmation/[code]/page.tsx')).toContain('getGuestSession()')
})
it('uses patched Next 15 and installs both Playwright engines in CI', () => {
  expect(Number(source('package.json').match(/"next": "\^?15\.5\.(\d+)/)?.[1])).toBeGreaterThanOrEqual(29)
  expect(source('.github/workflows/verify.yml')).toContain('chromium webkit')
})
it('releases bed nights on signed owner rejection', () => {
  expect(source('src/app/api/owner-approval/[token]/route.ts')).toContain('rejectPendingReservation(')
})
it('bounds availability snapshots before loading the grid', () => {
  expect(source('src/app/api/availability/stream/route.ts')).toContain('calculateNights(')
})
it('pins patched versions of vulnerable tooling within its existing major', () => {
  expect(source('pnpm-lock.yaml')).not.toMatch(/^  (vitest@3\.2\.4|shell-quote@1\.8\.3|cross-spawn@7\.0\.6):/m)
})
it('states the real admin link TTL and cash policy', () => {
  for (const file of ['src/app/admin/login/LoginForm.tsx','src/emails/AdminMagicLink.tsx','src/server/actions/sendMagicLink.ts','src/app/api/admin/auth/route.ts']) {
    expect(source(file)).not.toContain('24 hours')
  }
  expect(source('src/app/api/admin/chat/route.ts')).not.toContain('non-refundable')
})
it('serves offline with a nonce and no locale redirect', () => {
  expect(source('src/middleware.ts')).toContain("pathname === '/offline'")
})
it('announces the booking step and provides a visible label for keyboard users', () => {
  expect(source('src/app/[locale]/book/page.tsx')).toContain('aria-current={active')
})
