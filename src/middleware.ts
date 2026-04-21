import createMiddleware from 'next-intl/middleware'
import { routing } from './lib/i18n'

export default createMiddleware(routing)

export const config = {
  // Match only locale-prefixed paths — exclude admin, api, and static files
  matcher: [
    '/((?!_next|api|admin|favicon.ico|brand|photos|assets|robots.txt|sitemap.xml).*)',
  ],
}
