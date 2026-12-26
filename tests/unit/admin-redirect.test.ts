import { expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/admin/auth/route'

vi.mock('@/server/auth', () => ({ verifyMagicLinkToken: async () => false }))

it('keeps admin session redirects relative to the browser origin', async () => {
  const response = await GET(new NextRequest('http://localhost:4321/api/admin/auth?token=invalid'))
  expect(response.headers.get('location')).toBe('/admin/login?error=invalid_token')
})
