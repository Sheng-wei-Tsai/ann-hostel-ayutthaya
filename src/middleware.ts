import { NextRequest, NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './lib/i18n'

const intlMiddleware = createMiddleware(routing)

function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://www.googletagmanager.com https://www.google-analytics.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://api.anthropic.com",
    "worker-src 'self' blob:",
    "frame-src https://www.openstreetmap.org https://www.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    // Production only: Safari/WebKit honors this on http://localhost (unlike
    // Chromium) and upgrades every asset to https, which the dev server
    // cannot serve — the site loads completely unstyled in Safari.
    ...(process.env.NODE_ENV === 'development' ? [] : ['upgrade-insecure-requests']),
  ].join('; ')
}

export default function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const csp = buildCsp(nonce)

  // Forward nonce to server components via request header
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)

  requestHeaders.set('x-site-path', request.nextUrl.pathname)
  requestHeaders.set('Content-Security-Policy', csp)
  const response = request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname === '/offline'
    ? NextResponse.next({ request: { headers: requestHeaders } })
    : intlMiddleware(new NextRequest(request, { headers: requestHeaders }))

  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  // Serve PWA resources directly. Admin uses the same nonce without localization.
  matcher: [
    '/((?!_next|api|sw[.]js|manifest[.]webmanifest|icons|favicon.ico|brand|photos|assets|robots.txt|sitemap.xml).*)',
  ],
}
